import { PAAS_CONFIG, SYSTEM_PARAMS } from "@/config/cloudConfig";
import {
  calculateRequiredInstances,
  formatHourLabel,
  round2,
} from "@/lib/utils";
import type {
  ElasticityAnalysisResult,
  HourlyElasticityPoint,
} from "@/types";

export interface ElasticityOptions {
  instanceModel?: string;
  instanceCapacityRps?: number;
  hourlyRate?: number;
  targetUtilization?: number;
  minInstances?: number;
  scaleUpDelayHours?: number;
}

/**
 * Simulates 24-hour elastic scaling using the ABES PaaS specification by default
 * (150 RPS capacity, ₹6/hr, 70% target utilisation, minimum 1 instance,
 * 1-hour scale-up delay).
 *
 * Delay model (explicitly documented for viva):
 * - Hour 0 starts at warm steady-state: available[0] = max(minInstances, required[0]).
 * - For hours h = 1..23, reactive autoscaling observes demand at hour (h - 1) and
 *   provisions/scales that count for hour h: available[h] = max(minInstances, required[h - 1]).
 * - When traffic jumps up, available[h] < required[h] during hour h (scale-up delay),
 *   causing an SLA breach if incoming RPS exceeds effective capacity
 *   (available * capacity * targetUtilization), and a Hard Overload if it exceeds
 *   raw 100% capacity (available * capacity).
 */
export function runElasticitySimulation(
  trafficCurve: number[],
  options: ElasticityOptions = {}
): ElasticityAnalysisResult {
  const instanceModel = options.instanceModel ?? PAAS_CONFIG.name;
  const instanceCapacityRps = options.instanceCapacityRps ?? PAAS_CONFIG.capacityRps;
  const hourlyRate = options.hourlyRate ?? PAAS_CONFIG.hourlyRatePerInstance;
  const targetUtilization = options.targetUtilization ?? SYSTEM_PARAMS.targetUtilization;
  const minInstances = options.minInstances ?? SYSTEM_PARAMS.minInstances;
  const scaleUpDelayHours = options.scaleUpDelayHours ?? SYSTEM_PARAMS.scaleUpDelayHours;

  const effectiveCapacityPerInstanceRps = round2(
    instanceCapacityRps * targetUtilization
  );

  // Step 1: Required instances for every hour based strictly on traffic & target utilisation.
  const requiredList = trafficCurve.map((rps) =>
    calculateRequiredInstances(rps, instanceCapacityRps, targetUtilization, minInstances)
  );

  const fixedProvisionedInstances = Math.max(...requiredList, minInstances);
  const peakRps = Math.max(...trafficCurve, 0);

  // Step 2: Model available (dynamically provisioned) instances with scale-up delay.
  const hourlyData: HourlyElasticityPoint[] = [];
  const slaBreachHours: number[] = [];
  const hardOverloadHours: number[] = [];

  let totalRequiredInstanceHoursDay = 0;
  let totalDynamicInstanceHoursDay = 0;
  let totalDrainWasteInstanceHoursDay = 0;

  for (let hour = 0; hour < trafficCurve.length; hour++) {
    const demandRps = trafficCurve[hour] ?? 0;
    const requiredInstances = requiredList[hour] ?? minInstances;

    let availableInstances: number;
    if (scaleUpDelayHours <= 0 || hour < scaleUpDelayHours) {
      // Warm start at hour 0 using initial baseline demand.
      availableInstances = requiredInstances;
    } else {
      // Delayed reactive scaling: capacity matches demand observed `delay` hours ago.
      const observedHour = Math.max(0, hour - scaleUpDelayHours);
      availableInstances = Math.max(minInstances, requiredList[observedHour] ?? minInstances);
    }

    const actualEffectiveCapacityRps = round2(
      availableInstances * effectiveCapacityPerInstanceRps
    );
    const actualRawCapacityRps = round2(availableInstances * instanceCapacityRps);
    const utilizationPercent =
      actualRawCapacityRps > 0 ? round2((demandRps / actualRawCapacityRps) * 100) : 0;

    // Target SLA breach: exceeds 70% target utilisation threshold (i.e. available < required).
    const isSlaBreach = demandRps > actualEffectiveCapacityRps;
    // Hard overload: exceeds 100% raw capacity of running instances (requests would drop).
    const isHardOverload = demandRps > actualRawCapacityRps;

    if (isSlaBreach) slaBreachHours.push(hour);
    if (isHardOverload) hardOverloadHours.push(hour);

    let scaleEvent: HourlyElasticityPoint["scaleEvent"] = "steady";
    if (availableInstances < requiredInstances) {
      scaleEvent = "scale-up-delay";
    } else if (availableInstances > requiredInstances) {
      scaleEvent = "scale-down-draining";
      totalDrainWasteInstanceHoursDay += availableInstances - requiredInstances;
    }

    totalRequiredInstanceHoursDay += requiredInstances;
    totalDynamicInstanceHoursDay += availableInstances;

    hourlyData.push({
      hour,
      hourLabel: formatHourLabel(hour),
      demandRps: round2(demandRps),
      requiredInstances,
      availableInstances,
      fixedProvisionedInstances,
      dynamicProvisionedInstances: availableInstances,
      actualEffectiveCapacityRps,
      actualRawCapacityRps,
      utilizationPercent,
      isSlaBreach,
      isHardOverload,
      scaleEvent,
      fixedHourlyCost: round2(fixedProvisionedInstances * hourlyRate),
      dynamicHourlyCost: round2(availableInstances * hourlyRate),
    });
  }

  const totalFixedInstanceHoursDay = fixedProvisionedInstances * trafficCurve.length;

  // Over-provisioning waste of Fixed provisioning compared to actual required instance-hours.
  const overProvisioningWastePercent =
    totalFixedInstanceHoursDay > 0
      ? round2(
          ((totalFixedInstanceHoursDay - totalRequiredInstanceHoursDay) /
            totalFixedInstanceHoursDay) *
            100
        )
      : 0;

  // Extra draining instance-hours kept alive by reactive dynamic scaling.
  const dynamicDrainWastePercent =
    totalDynamicInstanceHoursDay > 0
      ? round2((totalDrainWasteInstanceHoursDay / totalDynamicInstanceHoursDay) * 100)
      : 0;

  // Monthly comparison over billingDays (30 days = 720 hours).
  const fixedMonthlyCost = round2(
    totalFixedInstanceHoursDay * SYSTEM_PARAMS.billingDays * hourlyRate
  );
  const dynamicMonthlyCost = round2(
    totalDynamicInstanceHoursDay * SYSTEM_PARAMS.billingDays * hourlyRate
  );
  const monthlySavings = round2(fixedMonthlyCost - dynamicMonthlyCost);
  const savingsPercent =
    fixedMonthlyCost > 0 ? round2((monthlySavings / fixedMonthlyCost) * 100) : 0;

  return {
    instanceModel,
    instanceCapacityRps,
    effectiveCapacityPerInstanceRps,
    targetUtilizationPercent: round2(targetUtilization * 100),
    hourlyRate,
    scaleUpDelayHours,
    minInstances,
    peakRps: round2(peakRps),
    fixedProvisionedInstances,
    totalRequiredInstanceHoursDay,
    totalDynamicInstanceHoursDay,
    totalFixedInstanceHoursDay,
    overProvisioningWastePercent,
    dynamicDrainWastePercent,
    fixedMonthlyCost,
    dynamicMonthlyCost,
    monthlySavings,
    savingsPercent,
    slaBreachHours,
    hardOverloadHours,
    slaBreachCount: slaBreachHours.length,
    hardOverloadCount: hardOverloadHours.length,
    hourlyData,
    formulas: {
      requiredInstances: `CEILING(RPS / (${instanceCapacityRps} × ${targetUtilization})) [min ${minInstances}]`,
      overProvisioning:
        "((Fixed Instance-Hours − Required Instance-Hours) / Fixed Instance-Hours) × 100",
      savings: "(Fixed Instance-Hours − Dynamic Instance-Hours) × 30 days × ₹/hr",
    },
  };
}
