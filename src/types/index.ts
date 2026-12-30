import type { VmTierId } from "@/config/cloudConfig";

export type ServiceModel = "IaaS" | "PaaS" | "SaaS";

export type DeploymentModel =
  | "Public Cloud"
  | "Private Cloud"
  | "Hybrid Cloud"
  | "Community Cloud";

export type ApplicationType = "deploy" | "consume";

export type CostOptionId =
  | "on-demand-iaas"
  | "reserved-iaas"
  | "paas"
  | "saas"
  | "on-premise";

export interface WorkloadInput {
  applicationName: string;
  users: number;
  storageGb: number;
  transferOutGb: number;
  osControlRequired: boolean;
  dataOnCampus: boolean;
  /** Whether the user deploys custom code ("deploy") or uses an existing app ("consume"). */
  applicationType?: ApplicationType;
  /** Optional: shared across partner institutions/organizations (triggers Community Cloud). */
  sharedConsortium?: boolean;
  /** Exactly 24 hourly request-per-second (RPS) values for hours 00:00–23:00. */
  trafficCurve: number[];
}

export interface NormalizedWorkloadInput extends WorkloadInput {
  applicationType: ApplicationType;
  sharedConsortium: boolean;
}

export interface TriggeredRule {
  id: string;
  category: "Service Model" | "Deployment Model";
  condition: string;
  outcome: string;
  explanation: string;
}

export interface RecommendationResult {
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  confidence: "High" | "Medium";
  serviceRationale: string;
  deploymentRationale: string;
  triggeredRules: TriggeredRule[];
  alternativesConsidered: {
    model: string;
    reasonNotSelected: string;
  }[];
  trafficStats: {
    minRps: number;
    avgRps: number;
    peakRps: number;
    peakHour: number;
    peakToAvgRatio: number;
  };
}

export interface VmTierComparison {
  id: VmTierId;
  name: string;
  vcpu: number;
  ramGb: number;
  capacityRps: number;
  effectiveCapacityRps: number;
  hourlyRate: number;
  peakInstances: number;
  dailyInstanceHours: number;
  monthlyInstanceHours: number;
  monthlyComputeCost: number;
  reservedMonthlyComputeCost: number;
  feasible: boolean;
  selected: boolean;
}

export interface CostOptionBreakdown {
  id: CostOptionId;
  name: string;
  shortName: string;
  computeCost: number;
  storageCost: number;
  transferCost: number;
  totalMonthlyCost: number;
  feasible: boolean;
  infeasibleReason: string | null;
  warnings: string[];
  details: {
    pricingSummary: string;
    instanceLabel: string;
    peakInstances: number;
    monthlyInstanceHours?: number;
    effectiveCapacityPerUnitRps?: number;
    selectedVmId?: VmTierId;
    hardwareAmortisationMonthly?: number;
    upkeepMonthly?: number;
    oneTimeCapex?: number;
    perInstanceMonthlyReserved?: number;
  };
  assumptions: string[];
}

export interface MixedCloudPlan {
  vmId: VmTierId;
  vmName: string;
  reservedInstances: number;
  peakOnDemandInstances: number;
  peakTotalInstances: number;
  reservedComputeCost: number;
  onDemandComputeCost: number;
  totalComputeCost: number;
  storageCost: number;
  transferCost: number;
  totalMonthlyCost: number;
  savingsVsOnDemand: number;
  savingsVsReserved: number;
  explanation: string;
  feasible: boolean;
  optionsEvaluated: {
    reservedCount: number;
    reservedCost: number;
    onDemandCost: number;
    totalComputeCost: number;
  }[];
}

export interface BreakEvenPoint {
  month: number;
  onPremiseCumulative: number;
  onDemandIaasCumulative: number;
  reservedIaasCumulative: number;
  paasCumulative: number;
  saasCumulative: number;
  cheapestCloudCumulative: number;
}

export interface BreakEvenAnalysis {
  cheapestCloudOptionId: CostOptionId | null;
  cheapestCloudOptionName: string;
  cheapestCloudMonthly: number;
  onPremiseOneTimeCapex: number;
  onPremiseMonthlyRecurring: number;
  onPremiseMonthlyAmortised: number;
  breakEvenMonth: number | null;
  onPremiseEverCheaperWithinHorizon: boolean;
  horizonMonths: number;
  summary: string;
  series: BreakEvenPoint[];
}

export interface CostAnalysisResult {
  options: CostOptionBreakdown[];
  cheapestFeasibleOptionId: CostOptionId | null;
  cheapestFeasibleOptionName: string | null;
  cheapestFeasibleCost: number | null;
  mostExpensiveFeasibleCost: number | null;
  monthlySavingsVsHighest: number;
  savingsPercentVsHighest: number;
  selectedVm: VmTierComparison;
  vmComparison: VmTierComparison[];
  storageCost: number;
  transferCost: number;
  mixedCloudPlan: MixedCloudPlan;
  breakEvenAnalysis: BreakEvenAnalysis;
}

export interface HourlyElasticityPoint {
  hour: number;
  hourLabel: string;
  demandRps: number;
  requiredInstances: number;
  availableInstances: number;
  fixedProvisionedInstances: number;
  dynamicProvisionedInstances: number;
  actualEffectiveCapacityRps: number;
  actualRawCapacityRps: number;
  utilizationPercent: number;
  /** True when demandRps > actualEffectiveCapacityRps (breaches 70% target SLA). */
  isSlaBreach: boolean;
  /** True when demandRps > actualRawCapacityRps (exceeds 100% hard ceiling). */
  isHardOverload: boolean;
  scaleEvent: "scale-up-delay" | "scale-down-draining" | "steady";
  fixedHourlyCost: number;
  dynamicHourlyCost: number;
}

export interface ElasticityAnalysisResult {
  instanceModel: string;
  instanceCapacityRps: number;
  effectiveCapacityPerInstanceRps: number;
  targetUtilizationPercent: number;
  hourlyRate: number;
  scaleUpDelayHours: number;
  minInstances: number;
  peakRps: number;
  fixedProvisionedInstances: number;
  totalRequiredInstanceHoursDay: number;
  totalDynamicInstanceHoursDay: number;
  totalFixedInstanceHoursDay: number;
  overProvisioningWastePercent: number;
  dynamicDrainWastePercent: number;
  fixedMonthlyCost: number;
  dynamicMonthlyCost: number;
  monthlySavings: number;
  savingsPercent: number;
  slaBreachHours: number[];
  hardOverloadHours: number[];
  slaBreachCount: number;
  hardOverloadCount: number;
  hourlyData: HourlyElasticityPoint[];
  formulas: {
    requiredInstances: string;
    overProvisioning: string;
    savings: string;
  };
}

export interface EstimateResult {
  workload: NormalizedWorkloadInput;
  recommendation: RecommendationResult;
  costAnalysis: CostAnalysisResult;
  elasticityAnalysis: ElasticityAnalysisResult;
  generatedAt: string;
}

export interface SavedScenario extends EstimateResult {
  id: string;
  applicationName: string;
  trafficCurve: number[];
  createdAt: string;
  updatedAt: string;
}

export interface ApiErrorResponse {
  error: string;
  details?: Record<string, string> | string[];
}
