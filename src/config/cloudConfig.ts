/**
 * CENTRAL CONFIGURATION — ABES Cloud Hackathon 2026 (Problem Statement 2)
 *
 * Every fixed system parameter, rate card price, capacity limit, and
 * illustrative traffic template lives in this single file.
 * Do NOT duplicate any of these numbers in services, components, or tests.
 * Changing a value here updates recommendations, cost calculations,
 * elasticity simulations, and the "How We Decide" page automatically.
 */

export const SYSTEM_PARAMS = {
  /** Target CPU/request utilisation before adding another instance (70%). */
  targetUtilization: 0.7,
  /** Always keep at least this many instances running. */
  minInstances: 1,
  /** Hours required for a newly requested instance to become available. */
  scaleUpDelayHours: 1,
  /** Days in a standard billing month. */
  billingDays: 30,
  /** Total hours in a billing month (30 days × 24 hours). */
  billingHours: 720,
  /** Number of hourly data points in a traffic curve. */
  trafficHours: 24,
  /** Peak-to-average ratio threshold used to flag bursty traffic for Hybrid Cloud. */
  burstyRatioThreshold: 2.5,
  /** Maximum practical instances per option before marking a plan infeasible. */
  maxInstancesPerOption: 50,
} as const;

export type VmTierId = "small" | "medium" | "large";

export interface VmSpec {
  readonly id: VmTierId;
  readonly name: string;
  readonly vcpu: number;
  readonly ramGb: number;
  readonly capacityRps: number;
  readonly hourlyRate: number;
}

/** ABES Cloud Rate Card — IaaS Virtual Machines (currency: INR / ₹). */
export const IAAS_VMS: readonly VmSpec[] = [
  {
    id: "small",
    name: "IaaS VM Small",
    vcpu: 2,
    ramGb: 4,
    capacityRps: 100,
    hourlyRate: 4,
  },
  {
    id: "medium",
    name: "IaaS VM Medium",
    vcpu: 4,
    ramGb: 8,
    capacityRps: 200,
    hourlyRate: 8,
  },
  {
    id: "large",
    name: "IaaS VM Large",
    vcpu: 8,
    ramGb: 16,
    capacityRps: 400,
    hourlyRate: 16,
  },
] as const;

/** Reserved IaaS pricing rules. */
export const RESERVED_IAAS = {
  /** 40% discount off on-demand hourly price. */
  discountRate: 0.4,
  /** Effective multiplier applied to the on-demand rate (1 - 0.4 = 0.60). */
  priceMultiplier: 0.6,
  /** Billed continuously for all 720 hours in the month. */
  billedHours: SYSTEM_PARAMS.billingHours,
} as const;

/** PaaS instance pricing and capacity. */
export const PAAS_CONFIG = {
  name: "PaaS Container Instance",
  hourlyRatePerInstance: 6,
  capacityRps: 150,
} as const;

/** SaaS per-user subscription pricing. */
export const SAAS_CONFIG = {
  name: "SaaS Subscription",
  monthlyRatePerUser: 150,
  unlimitedCapacity: true,
} as const;

/** On-premise physical server pricing and capacity. */
export const ON_PREMISE_CONFIG = {
  name: "On-Premise Server",
  /** One-time purchase cost per server in ₹. */
  hardwareCostPerServer: 240000,
  /** Straight-line amortisation period in months. */
  amortizationMonths: 36,
  /** Recurring power, cooling, and maintenance cost per server per month in ₹. */
  monthlyUpkeepPerServer: 3000,
  /** Maximum request capacity per physical server (RPS). */
  capacityRpsPerServer: 400,
} as const;

/** Shared metered add-on costs (applied consistently to every option). */
export const ADDITIONAL_COSTS = {
  /** Block/object storage cost in ₹ per GB-month. */
  storagePerGbMonth: 2,
  /** Outbound data transfer cost in ₹ per GB. */
  transferOutPerGb: 5,
} as const;

/** Validation bounds for user inputs. */
export const INPUT_LIMITS = {
  minAppNameLength: 2,
  maxAppNameLength: 80,
  minUsers: 1,
  maxUsers: 1_000_000,
  minStorageGb: 0,
  maxStorageGb: 1_000_000,
  minTransferGb: 0,
  maxTransferGb: 1_000_000,
  minRps: 0,
  maxRps: 100_000,
} as const;

/** Break-even analysis horizon (matches hardware amortisation period). */
export const BREAKEVEN_MONTHS = 36;

export interface TrafficTemplate {
  readonly id: "college-erp" | "food-delivery";
  readonly name: string;
  readonly description: string;
  readonly label: string;
  readonly suggestedDefaults: {
    users: number;
    storageGb: number;
    transferOutGb: number;
    osControlRequired: boolean;
    dataOnCampus: boolean;
    applicationType: "deploy" | "consume";
  };
  /** 24 hourly values (00:00 to 23:00) in requests per second (RPS). */
  readonly curve: readonly number[];
}

/**
 * Illustrative 24-hour traffic templates.
 * Users can load either template and freely edit every hourly value.
 */
export const TRAFFIC_TEMPLATES: readonly TrafficTemplate[] = [
  {
    id: "college-erp",
    name: "College ERP",
    description:
      "Daytime campus portal with attendance spikes around 9–11 AM and lab/exam traffic in the afternoon.",
    label: "Illustrative",
    suggestedDefaults: {
      users: 500,
      storageGb: 250,
      transferOutGb: 400,
      osControlRequired: false,
      dataOnCampus: true,
      applicationType: "deploy",
    },
    curve: [
      10, 8, 6, 5, 6, 12, 25, 60, 140, 260, 220, 180,
      110, 150, 210, 190, 130, 80, 55, 45, 35, 25, 18, 12,
    ],
  },
  {
    id: "food-delivery",
    name: "Food Delivery",
    description:
      "Consumer app with sharp lunch (12–2 PM) and dinner (7–10 PM) order surges and quiet overnight hours.",
    label: "Illustrative",
    suggestedDefaults: {
      users: 2000,
      storageGb: 180,
      transferOutGb: 800,
      osControlRequired: false,
      dataOnCampus: false,
      applicationType: "deploy",
    },
    curve: [
      15, 10, 8, 6, 6, 10, 20, 45, 80, 95, 120, 210,
      360, 310, 140, 90, 110, 160, 280, 440, 410, 260, 120, 45,
    ],
  },
] as const;

export const CURRENCY_SYMBOL = "₹";

export const HACKATHON_META = {
  appName: "CloudWise",
  subtitle: "Cloud Service-Model and Cost Advisor",
  college: "ABES Engineering College",
  course: "Fundamental Cloud Computing (25VA302)",
  event: "Cloud Hackathon 2026",
  problemNumber: 2,
} as const;
