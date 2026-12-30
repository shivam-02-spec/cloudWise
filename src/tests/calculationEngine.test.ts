import { describe, expect, it } from "vitest";
import {
  ADDITIONAL_COSTS,
  ON_PREMISE_CONFIG,
  RESERVED_IAAS,
  SAAS_CONFIG,
  SYSTEM_PARAMS,
} from "@/config/cloudConfig";
import { calculateCostAnalysis } from "@/services/costService";
import { runElasticitySimulation } from "@/services/elasticityService";
import { generateRecommendation } from "@/services/recommendationService";
import type { NormalizedWorkloadInput } from "@/types";

function makeWorkload(
  overrides: Partial<NormalizedWorkloadInput> = {}
): NormalizedWorkloadInput {
  return {
    applicationName: "Test App",
    users: 100,
    storageGb: 50,
    transferOutGb: 100,
    osControlRequired: false,
    dataOnCampus: false,
    applicationType: "deploy",
    sharedConsortium: false,
    trafficCurve: Array(24).fill(50),
    ...overrides,
  };
}

describe("Recommendation Engine", () => {
  it("recommends IaaS when OS-level control is required", () => {
    const rec = generateRecommendation(makeWorkload({ osControlRequired: true }));
    expect(rec.serviceModel).toBe("IaaS");
    expect(rec.triggeredRules.some((r) => r.id === "RULE-S1")).toBe(true);
  });

  it("recommends PaaS when deploying custom app without OS control", () => {
    const rec = generateRecommendation(
      makeWorkload({ osControlRequired: false, applicationType: "deploy" })
    );
    expect(rec.serviceModel).toBe("PaaS");
  });

  it("recommends SaaS when consuming an existing app without OS control", () => {
    const rec = generateRecommendation(
      makeWorkload({ osControlRequired: false, applicationType: "consume" })
    );
    expect(rec.serviceModel).toBe("SaaS");
  });

  it("recommends Private Cloud for steady on-campus workloads", () => {
    const rec = generateRecommendation(
      makeWorkload({ dataOnCampus: true, trafficCurve: Array(24).fill(100) })
    );
    expect(rec.deploymentModel).toBe("Private Cloud");
  });

  it("recommends Hybrid Cloud for bursty on-campus workloads", () => {
    const curve = Array(24).fill(20);
    curve[12] = 400; // high peak-to-average ratio
    const rec = generateRecommendation(
      makeWorkload({ dataOnCampus: true, trafficCurve: curve })
    );
    expect(rec.deploymentModel).toBe("Hybrid Cloud");
  });

  it("recommends Community Cloud when shared consortium is enabled", () => {
    const rec = generateRecommendation(
      makeWorkload({ sharedConsortium: true, dataOnCampus: true })
    );
    expect(rec.deploymentModel).toBe("Community Cloud");
  });

  it("recommends Public Cloud when no residency or consortium constraints exist", () => {
    const rec = generateRecommendation(makeWorkload());
    expect(rec.deploymentModel).toBe("Public Cloud");
  });
});

describe("Cost Calculation Engine", () => {
  it("handles zero traffic cleanly with minimum 1 instance", () => {
    const analysis = calculateCostAnalysis(makeWorkload({ trafficCurve: Array(24).fill(0) }));
    expect(analysis.selectedVm.peakInstances).toBe(SYSTEM_PARAMS.minInstances);
    const paas = analysis.options.find((o) => o.id === "paas")!;
    expect(paas.details.peakInstances).toBe(1);
    expect(paas.computeCost).toBe(720 * 6);
  });

  it("applies exact storage, transfer, and SaaS pricing formulas", () => {
    const workload = makeWorkload({ users: 200, storageGb: 100, transferOutGb: 50 });
    const analysis = calculateCostAnalysis(workload);

    expect(analysis.storageCost).toBe(100 * ADDITIONAL_COSTS.storagePerGbMonth);
    expect(analysis.transferCost).toBe(50 * ADDITIONAL_COSTS.transferOutPerGb);

    const saas = analysis.options.find((o) => o.id === "saas")!;
    expect(saas.computeCost).toBe(200 * SAAS_CONFIG.monthlyRatePerUser);
    expect(saas.totalMonthlyCost).toBe(
      200 * SAAS_CONFIG.monthlyRatePerUser + 200 + 250
    );
  });

  it("applies exact 40% Reserved IaaS discount across 720 hours", () => {
    const analysis = calculateCostAnalysis(
      makeWorkload({ trafficCurve: Array(24).fill(60) }) // fits 1 VM Small (70 RPS @ 70%)
    );
    const reserved = analysis.options.find((o) => o.id === "reserved-iaas")!;
    expect(analysis.selectedVm.id).toBe("small");
    expect(reserved.computeCost).toBeCloseTo(
      1 * 4 * RESERVED_IAAS.billedHours * RESERVED_IAAS.priceMultiplier,
      2
    );
  });

  it("computes On-Premise amortisation over 36 months plus upkeep", () => {
    const analysis = calculateCostAnalysis(
      makeWorkload({ trafficCurve: Array(24).fill(200) }) // 1 server (280 RPS @ 70%)
    );
    const onPrem = analysis.options.find((o) => o.id === "on-premise")!;
    const expectedAmort =
      ON_PREMISE_CONFIG.hardwareCostPerServer / ON_PREMISE_CONFIG.amortizationMonths;
    expect(onPrem.details.peakInstances).toBe(1);
    expect(onPrem.details.hardwareAmortisationMonthly).toBeCloseTo(expectedAmort, 2);
    expect(onPrem.details.upkeepMonthly).toBe(ON_PREMISE_CONFIG.monthlyUpkeepPerServer);
  });

  it("marks SaaS and PaaS infeasible when OS-level control is required", () => {
    const analysis = calculateCostAnalysis(makeWorkload({ osControlRequired: true }));
    expect(analysis.options.find((o) => o.id === "saas")?.feasible).toBe(false);
    expect(analysis.options.find((o) => o.id === "paas")?.feasible).toBe(false);
    expect(analysis.options.find((o) => o.id === "on-demand-iaas")?.feasible).toBe(true);
  });

  it("flags extremely high traffic as infeasible beyond max cluster limit", () => {
    const analysis = calculateCostAnalysis(
      makeWorkload({ trafficCurve: Array(24).fill(50000) })
    );
    const paas = analysis.options.find((o) => o.id === "paas")!;
    expect(paas.feasible).toBe(false);
    expect(paas.infeasibleReason).toContain("exceeding");
  });

  it("computes Mixed Cloud Plan savings <= pure on-demand and pure reserved", () => {
    const curve = Array(24).fill(70);
    curve[12] = 350;
    curve[13] = 350;
    const analysis = calculateCostAnalysis(makeWorkload({ trafficCurve: curve }));
    const onDemand = analysis.options.find((o) => o.id === "on-demand-iaas")!;
    const reserved = analysis.options.find((o) => o.id === "reserved-iaas")!;
    expect(analysis.mixedCloudPlan.totalMonthlyCost).toBeLessThanOrEqual(
      onDemand.totalMonthlyCost
    );
    expect(analysis.mixedCloudPlan.totalMonthlyCost).toBeLessThanOrEqual(
      reserved.totalMonthlyCost
    );
  });
});

describe("Elasticity Simulator", () => {
  it("keeps minimum 1 instance at zero traffic with 0 SLA breaches", () => {
    const sim = runElasticitySimulation(Array(24).fill(0));
    expect(sim.fixedProvisionedInstances).toBe(1);
    expect(sim.slaBreachCount).toBe(0);
    expect(sim.overProvisioningWastePercent).toBe(0);
    expect(sim.monthlySavings).toBe(0);
  });

  it("detects scale-up delay SLA breaches and hard overloads accurately", () => {
    const curve = Array(24).fill(50); // 1 instance required (eff cap 105, raw cap 150)
    curve[10] = 260; // requires ceil(260/105) = 3 instances, only 1 available -> breach + hard overload
    const sim = runElasticitySimulation(curve);

    expect(sim.hourlyData[10]?.requiredInstances).toBe(3);
    expect(sim.hourlyData[10]?.availableInstances).toBe(1);
    expect(sim.hourlyData[10]?.isSlaBreach).toBe(true);
    expect(sim.hourlyData[10]?.isHardOverload).toBe(true);
    // By hour 11, the 3 instances come online
    expect(sim.hourlyData[11]?.availableInstances).toBe(3);
    expect(sim.hourlyData[11]?.isSlaBreach).toBe(false);
    expect(sim.slaBreachHours).toContain(10);
  });

  it("calculates over-provisioning waste and positive savings on spiky workloads", () => {
    const curve = Array(24).fill(50);
    curve[12] = 400; // requires 4 instances
    const sim = runElasticitySimulation(curve);
    expect(sim.fixedProvisionedInstances).toBe(4);
    expect(sim.overProvisioningWastePercent).toBeGreaterThan(50);
    expect(sim.monthlySavings).toBeGreaterThan(0);
  });
});
