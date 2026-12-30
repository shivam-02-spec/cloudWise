import { calculateCostAnalysis } from "@/services/costService";
import { runElasticitySimulation } from "@/services/elasticityService";
import { generateRecommendation } from "@/services/recommendationService";
import type { EstimateResult, NormalizedWorkloadInput } from "@/types";

/**
 * Orchestrates the complete stateless CloudWise analysis pipeline:
 * 1. Service & deployment model recommendation
 * 2. 5-option monthly cost analysis + Mixed Cloud + Break-Even
 * 3. 24-hour PaaS elasticity simulation with 1-hour scale-up delay
 */
export function runCompleteEstimate(
  workload: NormalizedWorkloadInput
): EstimateResult {
  const recommendation = generateRecommendation(workload);
  const costAnalysis = calculateCostAnalysis(workload);
  const elasticityAnalysis = runElasticitySimulation(workload.trafficCurve);

  return {
    workload,
    recommendation,
    costAnalysis,
    elasticityAnalysis,
    generatedAt: new Date().toISOString(),
  };
}
