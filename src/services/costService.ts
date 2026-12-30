import {
  ADDITIONAL_COSTS,
  BREAKEVEN_MONTHS,
  IAAS_VMS,
  ON_PREMISE_CONFIG,
  PAAS_CONFIG,
  RESERVED_IAAS,
  SAAS_CONFIG,
  SYSTEM_PARAMS,
  type VmSpec,
} from "@/config/cloudConfig";
import { calculateRequiredInstances, formatINR, round2 } from "@/lib/utils";
import type {
  BreakEvenAnalysis,
  BreakEvenPoint,
  CostAnalysisResult,
  CostOptionBreakdown,
  MixedCloudPlan,
  NormalizedWorkloadInput,
  VmTierComparison,
} from "@/types";

/**
 * Evaluates a single IaaS VM tier across the 24-hour curve.
 */
function evaluateVmTier(vm: VmSpec, trafficCurve: number[]): VmTierComparison {
  let dailyInstanceHours = 0;
  let peakInstances: number = SYSTEM_PARAMS.minInstances;

  for (const rps of trafficCurve) {
    const needed = calculateRequiredInstances(
      rps,
      vm.capacityRps,
      SYSTEM_PARAMS.targetUtilization,
      SYSTEM_PARAMS.minInstances
    );
    dailyInstanceHours += needed;
    if (needed > peakInstances) peakInstances = needed;
  }

  const monthlyInstanceHours = dailyInstanceHours * SYSTEM_PARAMS.billingDays;
  const monthlyComputeCost = round2(monthlyInstanceHours * vm.hourlyRate);
  const reservedMonthlyComputeCost = round2(
    peakInstances * vm.hourlyRate * RESERVED_IAAS.billedHours * RESERVED_IAAS.priceMultiplier
  );

  return {
    id: vm.id,
    name: vm.name,
    vcpu: vm.vcpu,
    ramGb: vm.ramGb,
    capacityRps: vm.capacityRps,
    effectiveCapacityRps: round2(vm.capacityRps * SYSTEM_PARAMS.targetUtilization),
    hourlyRate: vm.hourlyRate,
    peakInstances,
    dailyInstanceHours,
    monthlyInstanceHours,
    monthlyComputeCost,
    reservedMonthlyComputeCost,
    feasible: peakInstances <= SYSTEM_PARAMS.maxInstancesPerOption,
    selected: false,
  };
}

/**
 * BONUS B: Mixed Cloud Plan — optimal combination of Reserved IaaS instances
 * for predictable baseline load and On-Demand IaaS instances for traffic peaks.
 */
function calculateMixedCloudPlan(
  selectedVm: VmTierComparison,
  trafficCurve: number[],
  storageCost: number,
  transferCost: number,
  pureOnDemandTotal: number,
  pureReservedTotal: number
): MixedCloudPlan {
  const hourlyCounts = trafficCurve.map((rps) =>
    calculateRequiredInstances(
      rps,
      selectedVm.capacityRps,
      SYSTEM_PARAMS.targetUtilization,
      SYSTEM_PARAMS.minInstances
    )
  );
  const peakTotalInstances = Math.max(...hourlyCounts, SYSTEM_PARAMS.minInstances);

  const optionsEvaluated: MixedCloudPlan["optionsEvaluated"] = [];
  let bestReservedCount = 0;
  let bestReservedCost = 0;
  let bestOnDemandCost = Number.POSITIVE_INFINITY;
  let bestTotalCompute = Number.POSITIVE_INFINITY;

  const maxSearch = Math.min(peakTotalInstances, SYSTEM_PARAMS.maxInstancesPerOption);
  for (let r = 0; r <= maxSearch; r++) {
    const reservedCost = round2(
      r * selectedVm.hourlyRate * RESERVED_IAAS.billedHours * RESERVED_IAAS.priceMultiplier
    );
    let dailyOnDemandHours = 0;
    for (const needed of hourlyCounts) {
      dailyOnDemandHours += Math.max(0, needed - r);
    }
    const onDemandCost = round2(
      dailyOnDemandHours * SYSTEM_PARAMS.billingDays * selectedVm.hourlyRate
    );
    const totalComputeCost = round2(reservedCost + onDemandCost);

    optionsEvaluated.push({
      reservedCount: r,
      reservedCost,
      onDemandCost,
      totalComputeCost,
    });

    if (totalComputeCost < bestTotalCompute) {
      bestTotalCompute = totalComputeCost;
      bestReservedCount = r;
      bestReservedCost = reservedCost;
      bestOnDemandCost = onDemandCost;
    }
  }

  const peakOnDemandInstances = Math.max(0, peakTotalInstances - bestReservedCount);
  const totalMonthlyCost = round2(bestTotalCompute + storageCost + transferCost);
  const savingsVsOnDemand = round2(pureOnDemandTotal - totalMonthlyCost);
  const savingsVsReserved = round2(pureReservedTotal - totalMonthlyCost);

  let explanation: string;
  if (bestReservedCount === 0) {
    explanation = `With your spiky traffic pattern, keeping 0 reserved instances and scaling 100% on-demand (${peakOnDemandInstances} peak ${selectedVm.name}) minimises compute cost.`;
  } else if (peakOnDemandInstances === 0) {
    explanation = `Your traffic is steady enough that reserving all ${bestReservedCount} ${selectedVm.name} instance(s) for 720 hours gives the lowest total cost.`;
  } else {
    explanation = `Reserve ${bestReservedCount} ${selectedVm.name} instance(s) for continuous base load (40% discount, 720 hrs/month) and burst up to ${peakOnDemandInstances} additional on-demand instance(s) only during peak hours.`;
  }

  return {
    vmId: selectedVm.id,
    vmName: selectedVm.name,
    reservedInstances: bestReservedCount,
    peakOnDemandInstances,
    peakTotalInstances,
    reservedComputeCost: bestReservedCost,
    onDemandComputeCost: bestOnDemandCost,
    totalComputeCost: bestTotalCompute,
    storageCost,
    transferCost,
    totalMonthlyCost,
    savingsVsOnDemand,
    savingsVsReserved,
    explanation,
    feasible: selectedVm.feasible,
    optionsEvaluated,
  };
}

/**
 * BONUS A: Break-Even Analysis — cumulative cash flow of Cloud options vs
 * On-Premise (upfront hardware CapEx + recurring monthly upkeep, storage & transfer).
 */
function calculateBreakEvenAnalysis(
  options: CostOptionBreakdown[],
  onPremServerCount: number,
  storageCost: number,
  transferCost: number
): BreakEvenAnalysis {
  const byId = new Map(options.map((opt) => [opt.id, opt]));
  const onDemand = byId.get("on-demand-iaas");
  const reserved = byId.get("reserved-iaas");
  const paas = byId.get("paas");
  const saas = byId.get("saas");
  const onPrem = byId.get("on-premise");

  const cloudFeasible = options.filter(
    (opt) => opt.id !== "on-premise" && opt.feasible
  );
  const cheapestCloud =
    cloudFeasible.length > 0
      ? cloudFeasible.reduce((min, opt) =>
          opt.totalMonthlyCost < min.totalMonthlyCost ? opt : min
        )
      : null;

  const onPremOneTimeCapex = onPremServerCount * ON_PREMISE_CONFIG.hardwareCostPerServer;
  const onPremUpkeep = onPremServerCount * ON_PREMISE_CONFIG.monthlyUpkeepPerServer;
  const onPremMonthlyRecurring = round2(onPremUpkeep + storageCost + transferCost);
  const onPremMonthlyAmortised = onPrem ? onPrem.totalMonthlyCost : 0;

  const series: BreakEvenPoint[] = [];
  let breakEvenMonth: number | null = null;

  for (let month = 0; month <= BREAKEVEN_MONTHS; month++) {
    const onPremCum = round2(onPremOneTimeCapex + onPremMonthlyRecurring * month);
    const cheapestCloudCum = cheapestCloud
      ? round2(cheapestCloud.totalMonthlyCost * month)
      : 0;

    if (
      breakEvenMonth === null &&
      month > 0 &&
      cheapestCloud &&
      onPremCum <= cheapestCloudCum
    ) {
      breakEvenMonth = month;
    }

    series.push({
      month,
      onPremiseCumulative: onPremCum,
      onDemandIaasCumulative: round2((onDemand?.totalMonthlyCost ?? 0) * month),
      reservedIaasCumulative: round2((reserved?.totalMonthlyCost ?? 0) * month),
      paasCumulative: round2((paas?.totalMonthlyCost ?? 0) * month),
      saasCumulative: round2((saas?.totalMonthlyCost ?? 0) * month),
      cheapestCloudCumulative: cheapestCloudCum,
    });
  }

  const cheapestCloudMonthly = cheapestCloud?.totalMonthlyCost ?? 0;
  let summary: string;
  if (!cheapestCloud) {
    summary = "No feasible cloud option available to compare against On-Premise.";
  } else if (breakEvenMonth !== null) {
    summary = `On-Premise (${formatINR(onPremOneTimeCapex)} upfront + ${formatINR(onPremMonthlyRecurring)}/mo recurring) breaks even with ${cheapestCloud.name} (${formatINR(cheapestCloudMonthly)}/mo) at month ${breakEvenMonth}. After month ${breakEvenMonth}, cumulative On-Premise spend becomes cheaper.`;
  } else if (onPremMonthlyRecurring >= cheapestCloudMonthly) {
    summary = `${cheapestCloud.name} (${formatINR(cheapestCloudMonthly)}/mo) is cheaper than On-Premise recurring upkeep alone (${formatINR(onPremMonthlyRecurring)}/mo), so On-Premise never breaks even at this workload scale.`;
  } else {
    const exactMonths = Math.ceil(
      onPremOneTimeCapex / (cheapestCloudMonthly - onPremMonthlyRecurring)
    );
    summary = `On-Premise does not break even within the ${BREAKEVEN_MONTHS}-month hardware lifecycle. At current load it would take ~${exactMonths} months to recover the ${formatINR(onPremOneTimeCapex)} upfront server cost versus ${cheapestCloud.name}.`;
  }

  return {
    cheapestCloudOptionId: cheapestCloud?.id ?? null,
    cheapestCloudOptionName: cheapestCloud?.name ?? "None feasible",
    cheapestCloudMonthly,
    onPremiseOneTimeCapex: round2(onPremOneTimeCapex),
    onPremiseMonthlyRecurring: onPremMonthlyRecurring,
    onPremiseMonthlyAmortised: onPremMonthlyAmortised,
    breakEvenMonth,
    onPremiseEverCheaperWithinHorizon: breakEvenMonth !== null,
    horizonMonths: BREAKEVEN_MONTHS,
    summary,
    series,
  };
}

/**
 * Full 5-option monthly cost comparison calculator powered exclusively by cloudConfig.ts.
 */
export function calculateCostAnalysis(
  workload: NormalizedWorkloadInput
): CostAnalysisResult {
  const { users, storageGb, transferOutGb, trafficCurve, osControlRequired, dataOnCampus } =
    workload;

  const peakRps = Math.max(...trafficCurve, 0);

  // Shared add-on costs (applied uniformly across all 5 options).
  const storageCost = round2(storageGb * ADDITIONAL_COSTS.storagePerGbMonth);
  const transferCost = round2(transferOutGb * ADDITIONAL_COSTS.transferOutPerGb);

  // ---- Evaluate all IaaS VM sizes and choose the lowest-cost feasible tier ----
  const vmComparison = IAAS_VMS.map((vm) => evaluateVmTier(vm, trafficCurve));

  const feasibleVms = vmComparison.filter((v) => v.feasible);
  const candidateVms = feasibleVms.length > 0 ? feasibleVms : vmComparison;

  // Pick lowest monthly on-demand compute cost; break ties by fewest peak instances,
  // then smallest VM index (already ordered Small -> Medium -> Large).
  let selectedVm = candidateVms[0]!;
  for (let i = 1; i < candidateVms.length; i++) {
    const candidate = candidateVms[i]!;
    if (
      candidate.monthlyComputeCost < selectedVm.monthlyComputeCost ||
      (candidate.monthlyComputeCost === selectedVm.monthlyComputeCost &&
        candidate.peakInstances < selectedVm.peakInstances)
    ) {
      selectedVm = candidate;
    }
  }
  selectedVm.selected = true;

  // Residency warning shared by public-cloud options when dataOnCampus is true.
  const residencyWarning = dataOnCampus
    ? "Data residency constraint: your workload requires data to remain on campus. Pure Public Cloud may require Hybrid architecture or compliance approval."
    : null;

  // ---- OPTION 1: On-Demand IaaS ----
  const onDemandCompute = selectedVm.monthlyComputeCost;
  const onDemandTotal = round2(onDemandCompute + storageCost + transferCost);
  const onDemandWarnings: string[] = [];
  if (residencyWarning) onDemandWarnings.push(residencyWarning);
  if (selectedVm.peakInstances > 1) {
    onDemandWarnings.push(
      `Peak load (${peakRps} RPS) exceeds one ${selectedVm.name} at ${SYSTEM_PARAMS.targetUtilization * 100}% target (${selectedVm.effectiveCapacityRps} RPS). Horizontal scaling to ${selectedVm.peakInstances} instances is required.`
    );
  }
  const onDemandOption: CostOptionBreakdown = {
    id: "on-demand-iaas",
    name: "On-Demand IaaS",
    shortName: "On-Demand",
    computeCost: onDemandCompute,
    storageCost,
    transferCost,
    totalMonthlyCost: onDemandTotal,
    feasible: selectedVm.feasible,
    infeasibleReason: selectedVm.feasible
      ? null
      : `Requires ${selectedVm.peakInstances} ${selectedVm.name} instances, exceeding the ${SYSTEM_PARAMS.maxInstancesPerOption}-instance cluster limit.`,
    warnings: onDemandWarnings,
    details: {
      pricingSummary: `${selectedVm.name} @ ₹${selectedVm.hourlyRate}/hr × ${selectedVm.monthlyInstanceHours.toLocaleString("en-IN")} instance-hrs`,
      instanceLabel: `${selectedVm.name} (up to ${selectedVm.peakInstances} active)`,
      peakInstances: selectedVm.peakInstances,
      monthlyInstanceHours: selectedVm.monthlyInstanceHours,
      effectiveCapacityPerUnitRps: selectedVm.effectiveCapacityRps,
      selectedVmId: selectedVm.id,
    },
    assumptions: [
      `Selected ${selectedVm.name} (${selectedVm.vcpu} vCPU, ${selectedVm.ramGb} GB RAM, ${selectedVm.capacityRps} RPS raw / ${selectedVm.effectiveCapacityRps} RPS at 70% target).`,
      `Hourly required instances billed for ${SYSTEM_PARAMS.billingDays} days (${SYSTEM_PARAMS.billingHours} hours total).`,
      "No upfront commitment; scale down during low-traffic hours (ideal before accounting for 1-hour scale-up delay).",
    ],
  };

  // ---- OPTION 2: Reserved IaaS ----
  const perInstanceMonthlyReserved = round2(
    selectedVm.hourlyRate * RESERVED_IAAS.billedHours * RESERVED_IAAS.priceMultiplier
  );
  const reservedCompute = selectedVm.reservedMonthlyComputeCost;
  const reservedTotal = round2(reservedCompute + storageCost + transferCost);
  const reservedWarnings: string[] = [];
  if (residencyWarning) reservedWarnings.push(residencyWarning);
  if (selectedVm.peakInstances > 1) {
    reservedWarnings.push(
      `Reserving ${selectedVm.peakInstances} ${selectedVm.name} instances covers peak demand (${peakRps} RPS) for all ${RESERVED_IAAS.billedHours} hours.`
    );
  }
  const reservedOption: CostOptionBreakdown = {
    id: "reserved-iaas",
    name: "Reserved IaaS",
    shortName: "Reserved",
    computeCost: reservedCompute,
    storageCost,
    transferCost,
    totalMonthlyCost: reservedTotal,
    feasible: selectedVm.feasible,
    infeasibleReason: selectedVm.feasible
      ? null
      : `Requires ${selectedVm.peakInstances} reserved ${selectedVm.name} instances, exceeding the ${SYSTEM_PARAMS.maxInstancesPerOption}-instance cluster limit.`,
    warnings: reservedWarnings,
    details: {
      pricingSummary: `${selectedVm.peakInstances} × ₹${selectedVm.hourlyRate}/hr × ${RESERVED_IAAS.billedHours} hrs × ${RESERVED_IAAS.priceMultiplier}`,
      instanceLabel: `${selectedVm.peakInstances} × ${selectedVm.name} (24×7)`,
      peakInstances: selectedVm.peakInstances,
      monthlyInstanceHours: selectedVm.peakInstances * RESERVED_IAAS.billedHours,
      effectiveCapacityPerUnitRps: selectedVm.effectiveCapacityRps,
      selectedVmId: selectedVm.id,
      perInstanceMonthlyReserved,
    },
    assumptions: [
      `${RESERVED_IAAS.discountRate * 100}% discount applied off on-demand price (multiplier ${RESERVED_IAAS.priceMultiplier}).`,
      `Charged continuously for all ${RESERVED_IAAS.billedHours} hours in the billing month.`,
      "Sized for peak RPS to prevent capacity shortages without dynamic scale-up delay.",
    ],
  };

  // ---- OPTION 3: PaaS ----
  let paasDailyInstanceHours = 0;
  let paasPeakInstances: number = SYSTEM_PARAMS.minInstances;
  const paasEffectiveCap = round2(
    PAAS_CONFIG.capacityRps * SYSTEM_PARAMS.targetUtilization
  );
  for (const rps of trafficCurve) {
    const needed = calculateRequiredInstances(
      rps,
      PAAS_CONFIG.capacityRps,
      SYSTEM_PARAMS.targetUtilization,
      SYSTEM_PARAMS.minInstances
    );
    paasDailyInstanceHours += needed;
    if (needed > paasPeakInstances) paasPeakInstances = needed;
  }
  const paasMonthlyInstanceHours = paasDailyInstanceHours * SYSTEM_PARAMS.billingDays;
  const paasCompute = round2(
    paasMonthlyInstanceHours * PAAS_CONFIG.hourlyRatePerInstance
  );
  const paasTotal = round2(paasCompute + storageCost + transferCost);
  const paasFeasibleByCapacity = paasPeakInstances <= SYSTEM_PARAMS.maxInstancesPerOption;
  const paasFeasible = paasFeasibleByCapacity && !osControlRequired;
  const paasWarnings: string[] = [];
  if (residencyWarning) paasWarnings.push(residencyWarning);

  let paasInfeasibleReason: string | null = null;
  if (osControlRequired) {
    paasInfeasibleReason =
      "PaaS abstracts away the operating system and cannot satisfy your OS-level control requirement.";
  } else if (!paasFeasibleByCapacity) {
    paasInfeasibleReason = `Requires ${paasPeakInstances} PaaS instances, exceeding the ${SYSTEM_PARAMS.maxInstancesPerOption}-instance cluster limit.`;
  }

  const paasOption: CostOptionBreakdown = {
    id: "paas",
    name: "PaaS",
    shortName: "PaaS",
    computeCost: paasCompute,
    storageCost,
    transferCost,
    totalMonthlyCost: paasTotal,
    feasible: paasFeasible,
    infeasibleReason: paasInfeasibleReason,
    warnings: paasWarnings,
    details: {
      pricingSummary: `₹${PAAS_CONFIG.hourlyRatePerInstance}/hr × ${paasMonthlyInstanceHours.toLocaleString("en-IN")} instance-hrs`,
      instanceLabel: `Up to ${paasPeakInstances} PaaS instance(s)`,
      peakInstances: paasPeakInstances,
      monthlyInstanceHours: paasMonthlyInstanceHours,
      effectiveCapacityPerUnitRps: paasEffectiveCap,
    },
    assumptions: [
      `Each PaaS instance handles ${PAAS_CONFIG.capacityRps} RPS raw (${paasEffectiveCap} RPS at ${SYSTEM_PARAMS.targetUtilization * 100}% target utilisation).`,
      "Scales one instance at a time based on the hourly traffic curve.",
      `Cost excludes scale-up draining overhead; see Elasticity Simulator for exact delay-adjusted PaaS billing.`,
    ],
  };

  // ---- OPTION 4: SaaS ----
  const saasCompute = round2(users * SAAS_CONFIG.monthlyRatePerUser);
  const saasTotal = round2(saasCompute + storageCost + transferCost);
  const saasFeasible = !osControlRequired;
  const saasWarnings: string[] = [];
  if (residencyWarning) saasWarnings.push(residencyWarning);

  const saasOption: CostOptionBreakdown = {
    id: "saas",
    name: "SaaS",
    shortName: "SaaS",
    computeCost: saasCompute,
    storageCost,
    transferCost,
    totalMonthlyCost: saasTotal,
    feasible: saasFeasible,
    infeasibleReason: saasFeasible
      ? null
      : "SaaS provides zero OS-level control and cannot host custom kernel/OS dependencies.",
    warnings: saasWarnings,
    details: {
      pricingSummary: `${users.toLocaleString("en-IN")} users × ₹${SAAS_CONFIG.monthlyRatePerUser}/user/month`,
      instanceLabel: "Unlimited capacity (managed)",
      peakInstances: 0,
    },
    assumptions: [
      "SaaS assumes an off-the-shelf product exists that matches your functional needs.",
      "Unlimited request capacity is included; cost scales strictly with user count.",
      "Shared storage and outbound transfer rates are added for apples-to-apples comparison.",
    ],
  };

  // ---- OPTION 5: On-Premise ----
  const onPremEffectiveCap = round2(
    ON_PREMISE_CONFIG.capacityRpsPerServer * SYSTEM_PARAMS.targetUtilization
  );
  const onPremServerCount = calculateRequiredInstances(
    peakRps,
    ON_PREMISE_CONFIG.capacityRpsPerServer,
    SYSTEM_PARAMS.targetUtilization,
    SYSTEM_PARAMS.minInstances
  );
  const monthlyAmortisationPerServer =
    ON_PREMISE_CONFIG.hardwareCostPerServer / ON_PREMISE_CONFIG.amortizationMonths;
  const hardwareAmortisationMonthly = round2(
    monthlyAmortisationPerServer * onPremServerCount
  );
  const upkeepMonthly = round2(
    ON_PREMISE_CONFIG.monthlyUpkeepPerServer * onPremServerCount
  );
  const onPremCompute = round2(hardwareAmortisationMonthly + upkeepMonthly);
  const onPremTotal = round2(onPremCompute + storageCost + transferCost);
  const onPremFeasible = onPremServerCount <= SYSTEM_PARAMS.maxInstancesPerOption;
  const oneTimeCapex = round2(
    onPremServerCount * ON_PREMISE_CONFIG.hardwareCostPerServer
  );

  const onPremOption: CostOptionBreakdown = {
    id: "on-premise",
    name: "On-Premise",
    shortName: "On-Prem",
    computeCost: onPremCompute,
    storageCost,
    transferCost,
    totalMonthlyCost: onPremTotal,
    feasible: onPremFeasible,
    infeasibleReason: onPremFeasible
      ? null
      : `Requires ${onPremServerCount} physical servers, exceeding the ${SYSTEM_PARAMS.maxInstancesPerOption}-server room capacity limit.`,
    warnings:
      onPremServerCount > 1
        ? [
            `Peak load (${peakRps} RPS) exceeds 1 server at 70% target (${onPremEffectiveCap} RPS). ${onPremServerCount} servers must be purchased upfront.`,
          ]
        : [],
    details: {
      pricingSummary: `(${formatINR(ON_PREMISE_CONFIG.hardwareCostPerServer)} ÷ ${ON_PREMISE_CONFIG.amortizationMonths} + ${formatINR(ON_PREMISE_CONFIG.monthlyUpkeepPerServer)}) × ${onPremServerCount} server(s)`,
      instanceLabel: `${onPremServerCount} physical server(s)`,
      peakInstances: onPremServerCount,
      effectiveCapacityPerUnitRps: onPremEffectiveCap,
      hardwareAmortisationMonthly,
      upkeepMonthly,
      oneTimeCapex,
    },
    assumptions: [
      `Each physical server costs ${formatINR(ON_PREMISE_CONFIG.hardwareCostPerServer)} upfront, amortised over ${ON_PREMISE_CONFIG.amortizationMonths} months (${formatINR(monthlyAmortisationPerServer, true)}/server/month).`,
      `Power, cooling, and upkeep cost ${formatINR(ON_PREMISE_CONFIG.monthlyUpkeepPerServer)}/server/month.`,
      `Server count is sized for peak traffic (${peakRps} RPS) at ${SYSTEM_PARAMS.targetUtilization * 100}% target utilisation.`,
      "Does not include IT staff salaries or real estate — only ABES rate card charges.",
    ],
  };

  const options: CostOptionBreakdown[] = [
    onDemandOption,
    reservedOption,
    paasOption,
    saasOption,
    onPremOption,
  ];

  // Determine cheapest & most expensive feasible options.
  const feasibleOptions = options.filter((opt) => opt.feasible);
  let cheapest: CostOptionBreakdown | null = null;
  let highest: CostOptionBreakdown | null = null;

  for (const opt of feasibleOptions) {
    if (!cheapest || opt.totalMonthlyCost < cheapest.totalMonthlyCost) {
      cheapest = opt;
    }
    if (!highest || opt.totalMonthlyCost > highest.totalMonthlyCost) {
      highest = opt;
    }
  }

  const monthlySavingsVsHighest =
    cheapest && highest ? round2(highest.totalMonthlyCost - cheapest.totalMonthlyCost) : 0;
  const savingsPercentVsHighest =
    cheapest && highest && highest.totalMonthlyCost > 0
      ? round2((monthlySavingsVsHighest / highest.totalMonthlyCost) * 100)
      : 0;

  // Bonus B: Mixed Cloud Plan
  const mixedCloudPlan = calculateMixedCloudPlan(
    selectedVm,
    trafficCurve,
    storageCost,
    transferCost,
    onDemandTotal,
    reservedTotal
  );

  // Bonus A: Break-Even Analysis
  const breakEvenAnalysis = calculateBreakEvenAnalysis(
    options,
    onPremServerCount,
    storageCost,
    transferCost
  );

  return {
    options,
    cheapestFeasibleOptionId: cheapest?.id ?? null,
    cheapestFeasibleOptionName: cheapest?.name ?? null,
    cheapestFeasibleCost: cheapest?.totalMonthlyCost ?? null,
    mostExpensiveFeasibleCost: highest?.totalMonthlyCost ?? null,
    monthlySavingsVsHighest,
    savingsPercentVsHighest,
    selectedVm,
    vmComparison,
    storageCost,
    transferCost,
    mixedCloudPlan,
    breakEvenAnalysis,
  };
}
