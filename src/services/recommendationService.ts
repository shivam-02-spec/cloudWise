import { SYSTEM_PARAMS } from "@/config/cloudConfig";
import { round2 } from "@/lib/utils";
import type {
  DeploymentModel,
  NormalizedWorkloadInput,
  RecommendationResult,
  ServiceModel,
  TriggeredRule,
} from "@/types";

/**
 * Computes summary traffic metrics from the 24-hour RPS array.
 */
function analyzeTraffic(trafficCurve: number[]) {
  let minRps = trafficCurve[0] ?? 0;
  let peakRps = trafficCurve[0] ?? 0;
  let peakHour = 0;
  let sumRps = 0;

  trafficCurve.forEach((rps, hour) => {
    if (rps < minRps) minRps = rps;
    if (rps > peakRps) {
      peakRps = rps;
      peakHour = hour;
    }
    sumRps += rps;
  });

  const avgRps = sumRps / trafficCurve.length;
  const peakToAvgRatio = avgRps > 0 ? peakRps / avgRps : 1;

  return {
    minRps: round2(minRps),
    avgRps: round2(avgRps),
    peakRps: round2(peakRps),
    peakHour,
    peakToAvgRatio: round2(peakToAvgRatio),
  };
}

/**
 * Deterministic rule-based Cloud Service-Model and Deployment-Model Advisor.
 * Never picks randomly and always returns the exact rules that triggered.
 */
export function generateRecommendation(
  workload: NormalizedWorkloadInput
): RecommendationResult {
  const trafficStats = analyzeTraffic(workload.trafficCurve);
  const triggeredRules: TriggeredRule[] = [];
  const alternativesConsidered: { model: string; reasonNotSelected: string }[] = [];

  // ---- 1. SERVICE MODEL DECISION ----
  let serviceModel: ServiceModel;
  let serviceRationale: string;

  if (workload.osControlRequired) {
    serviceModel = "IaaS";
    serviceRationale =
      "IaaS is recommended because your workload requires OS-level control (such as root access, custom system packages, kernel tuning, or specialised runtime daemons). Only IaaS exposes the full operating system layer.";
    triggeredRules.push({
      id: "RULE-S1",
      category: "Service Model",
      condition: "OS-level control required = Yes",
      outcome: "IaaS",
      explanation:
        "PaaS and SaaS abstract away the operating system, so workloads needing OS-level access must use IaaS.",
    });
    alternativesConsidered.push(
      {
        model: "PaaS",
        reasonNotSelected:
          "Managed platforms restrict root/OS access and do not allow arbitrary kernel or OS package changes.",
      },
      {
        model: "SaaS",
        reasonNotSelected:
          "SaaS delivers a ready-made application with zero control over the OS, runtime, or server stack.",
      }
    );
  } else if (workload.applicationType === "consume") {
    serviceModel = "SaaS";
    serviceRationale =
      "SaaS is recommended because you want to consume an existing ready-made application without deploying custom code or managing servers. You pay a predictable per-user subscription while the provider handles infrastructure, patching, and uptime.";
    triggeredRules.push({
      id: "RULE-S2",
      category: "Service Model",
      condition: "OS-level control required = No AND Application goal = Consume existing app",
      outcome: "SaaS",
      explanation:
        "When custom infrastructure and code deployment are unnecessary, SaaS minimises engineering effort and operational overhead.",
    });
    alternativesConsidered.push(
      {
        model: "IaaS",
        reasonNotSelected:
          "Requires provisioning VMs, installing software, and ongoing OS patching even though you only need to use a finished app.",
      },
      {
        model: "PaaS",
        reasonNotSelected:
          "Built for hosting custom application code; unnecessary overhead if an off-the-shelf SaaS solution fits your needs.",
      }
    );
  } else {
    serviceModel = "PaaS";
    serviceRationale =
      "PaaS is recommended because you are deploying your own application without needing OS-level control. PaaS lets your team focus on code while automatically handling OS patching, load balancing, and horizontal scaling in single-instance increments.";
    triggeredRules.push({
      id: "RULE-S3",
      category: "Service Model",
      condition: "OS-level control required = No AND Application goal = Deploy own app",
      outcome: "PaaS",
      explanation:
        "Without root OS requirements, PaaS gives the best balance of deployment speed, elasticity, and reduced maintenance.",
    });
    alternativesConsidered.push(
      {
        model: "IaaS",
        reasonNotSelected:
          "Adds OS patching, security hardening, and scaling scripts when no OS-level customisation was requested.",
      },
      {
        model: "SaaS",
        reasonNotSelected:
          "SaaS does not allow deploying and running your own custom application code.",
      }
    );
  }

  // ---- 2. DEPLOYMENT MODEL DECISION ----
  let deploymentModel: DeploymentModel;
  let deploymentRationale: string;
  let confidence: "High" | "Medium" = "High";
  const isBursty = trafficStats.peakToAvgRatio >= SYSTEM_PARAMS.burstyRatioThreshold;

  if (workload.dataOnCampus && workload.sharedConsortium) {
    deploymentModel = "Community Cloud";
    deploymentRationale =
      "Community Cloud is recommended because data must remain within campus/institution governance while being shared across partner organizations with common compliance rules.";
    triggeredRules.push({
      id: "RULE-D1",
      category: "Deployment Model",
      condition: "Data on campus = Yes AND Shared consortium = Yes",
      outcome: "Community Cloud",
      explanation:
        "A dedicated community infrastructure lets partner colleges or organisations share costs while enforcing mutual residency and compliance policies.",
    });
  } else if (workload.dataOnCampus && isBursty) {
    deploymentModel = "Hybrid Cloud";
    confidence = "Medium";
    deploymentRationale = `Hybrid Cloud is recommended because sensitive data must stay on campus, yet your traffic is highly bursty (peak-to-average ratio ${trafficStats.peakToAvgRatio}x ≥ ${SYSTEM_PARAMS.burstyRatioThreshold}x). Keep primary databases on campus (Private Cloud) and burst stateless web/API traffic to Public Cloud during peaks.`;
    triggeredRules.push({
      id: "RULE-D2",
      category: "Deployment Model",
      condition: `Data on campus = Yes AND Peak/Avg ratio (${trafficStats.peakToAvgRatio}x) ≥ ${SYSTEM_PARAMS.burstyRatioThreshold}x`,
      outcome: "Hybrid Cloud",
      explanation:
        "Combining on-campus Private storage with elastic Public Cloud compute satisfies residency rules without over-buying idle physical servers for rare spikes.",
    });
  } else if (workload.dataOnCampus) {
    deploymentModel = "Private Cloud";
    deploymentRationale = `Private Cloud is recommended because your data must remain on campus and your traffic variation is relatively steady (peak-to-average ratio ${trafficStats.peakToAvgRatio}x < ${SYSTEM_PARAMS.burstyRatioThreshold}x). Dedicated on-campus infrastructure meets strict residency policies predictably.`;
    triggeredRules.push({
      id: "RULE-D3",
      category: "Deployment Model",
      condition: `Data on campus = Yes AND Peak/Avg ratio (${trafficStats.peakToAvgRatio}x) < ${SYSTEM_PARAMS.burstyRatioThreshold}x`,
      outcome: "Private Cloud",
      explanation:
        "When data cannot leave campus and demand is steady, dedicated Private Cloud avoids public egress compliance issues.",
    });
  } else if (workload.sharedConsortium) {
    deploymentModel = "Community Cloud";
    deploymentRationale =
      "Community Cloud is recommended because the platform is shared among multiple partner institutions with common security or compliance requirements, even without strict on-campus residency.";
    triggeredRules.push({
      id: "RULE-D4",
      category: "Deployment Model",
      condition: "Data on campus = No AND Shared consortium = Yes",
      outcome: "Community Cloud",
      explanation:
        "A shared Community Cloud pools infrastructure across partner organisations with similar regulatory needs.",
    });
  } else {
    deploymentModel = "Public Cloud";
    deploymentRationale =
      "Public Cloud is recommended because there is no strict on-campus data residency constraint or multi-organisation consortium requirement. Public Cloud delivers pay-as-you-go elasticity, zero upfront hardware CapEx, and managed global reliability.";
    triggeredRules.push({
      id: "RULE-D5",
      category: "Deployment Model",
      condition: "Data on campus = No AND Shared consortium = No",
      outcome: "Public Cloud",
      explanation:
        "Without residency restrictions, Public Cloud lets startups scale up and down on demand without paying for idle physical hardware.",
    });
  }

  return {
    serviceModel,
    deploymentModel,
    confidence,
    serviceRationale,
    deploymentRationale,
    triggeredRules,
    alternativesConsidered,
    trafficStats,
  };
}
