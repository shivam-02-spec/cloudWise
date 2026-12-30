import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { ScenarioModel, type ScenarioDocument } from "@/models/Scenario";
import { runCompleteEstimate } from "@/services/estimateService";
import { isValidObjectIdFormat } from "@/validators/workloadValidator";
import type { NormalizedWorkloadInput, SavedScenario } from "@/types";

export class InvalidScenarioIdError extends Error {
  constructor(id: string) {
    super(`Invalid scenario ID format: "${id}". Expected a 24-character hex ObjectId.`);
    this.name = "InvalidScenarioIdError";
  }
}

export class ScenarioNotFoundError extends Error {
  constructor(id: string) {
    super(`Scenario with ID "${id}" was not found.`);
    this.name = "ScenarioNotFoundError";
  }
}

function serializeScenario(doc: ScenarioDocument | (Record<string, unknown> & { _id: unknown })): SavedScenario {
  const plain = doc as {
    _id: mongoose.Types.ObjectId | string;
    applicationName: string;
    workload: NormalizedWorkloadInput;
    trafficCurve: number[];
    recommendation: SavedScenario["recommendation"];
    costAnalysis: SavedScenario["costAnalysis"];
    elasticityAnalysis: SavedScenario["elasticityAnalysis"];
    createdAt: Date | string;
    updatedAt: Date | string;
  };

  return {
    id: String(plain._id),
    applicationName: plain.applicationName,
    workload: plain.workload,
    trafficCurve: plain.trafficCurve,
    recommendation: plain.recommendation,
    costAnalysis: plain.costAnalysis,
    elasticityAnalysis: plain.elasticityAnalysis,
    generatedAt:
      plain.updatedAt instanceof Date
        ? plain.updatedAt.toISOString()
        : String(plain.updatedAt),
    createdAt:
      plain.createdAt instanceof Date
        ? plain.createdAt.toISOString()
        : String(plain.createdAt),
    updatedAt:
      plain.updatedAt instanceof Date
        ? plain.updatedAt.toISOString()
        : String(plain.updatedAt),
  };
}

/**
 * Validates workload, runs the authoritative backend calculation engine,
 * and persists the scenario in MongoDB Atlas.
 */
export async function createScenario(
  workload: NormalizedWorkloadInput
): Promise<SavedScenario> {
  await connectToDatabase();
  const estimate = runCompleteEstimate(workload);

  const created = await ScenarioModel.create({
    applicationName: workload.applicationName,
    workload: estimate.workload,
    trafficCurve: workload.trafficCurve,
    recommendation: estimate.recommendation,
    costAnalysis: estimate.costAnalysis,
    elasticityAnalysis: estimate.elasticityAnalysis,
  });

  return serializeScenario(created);
}

/** Retrieves all saved scenarios sorted newest-first. */
export async function listScenarios(limit = 50): Promise<SavedScenario[]> {
  await connectToDatabase();
  const safeLimit = Math.min(Math.max(1, limit), 100);
  const docs = await ScenarioModel.find()
    .sort({ createdAt: -1 })
    .limit(safeLimit)
    .lean();

  return docs.map((doc) => serializeScenario(doc as unknown as Record<string, unknown> & { _id: unknown }));
}

/** Retrieves a single scenario by MongoDB ObjectId. */
export async function getScenarioById(id: string): Promise<SavedScenario> {
  if (!isValidObjectIdFormat(id)) {
    throw new InvalidScenarioIdError(id);
  }
  await connectToDatabase();
  const doc = await ScenarioModel.findById(id).lean();
  if (!doc) {
    throw new ScenarioNotFoundError(id);
  }
  return serializeScenario(doc as unknown as Record<string, unknown> & { _id: unknown });
}

/** Deletes a scenario by MongoDB ObjectId. */
export async function deleteScenarioById(id: string): Promise<SavedScenario> {
  if (!isValidObjectIdFormat(id)) {
    throw new InvalidScenarioIdError(id);
  }
  await connectToDatabase();
  const deleted = await ScenarioModel.findByIdAndDelete(id).lean();
  if (!deleted) {
    throw new ScenarioNotFoundError(id);
  }
  return serializeScenario(deleted as unknown as Record<string, unknown> & { _id: unknown });
}

/** Compares two saved scenarios side-by-side from MongoDB. */
export async function compareScenarios(
  idA: string,
  idB: string
): Promise<{
  scenarioA: SavedScenario;
  scenarioB: SavedScenario;
  differences: {
    usersDelta: number;
    storageDeltaGb: number;
    transferDeltaGb: number;
    peakRpsDelta: number;
    cheapestCostDelta: number | null;
    elasticitySavingsDelta: number;
    slaBreachDelta: number;
    sameServiceModel: boolean;
    sameDeploymentModel: boolean;
  };
}> {
  if (!isValidObjectIdFormat(idA)) throw new InvalidScenarioIdError(idA);
  if (!isValidObjectIdFormat(idB)) throw new InvalidScenarioIdError(idB);

  await connectToDatabase();
  const [docA, docB] = await Promise.all([
    ScenarioModel.findById(idA).lean(),
    ScenarioModel.findById(idB).lean(),
  ]);

  if (!docA) throw new ScenarioNotFoundError(idA);
  if (!docB) throw new ScenarioNotFoundError(idB);

  const scenarioA = serializeScenario(docA as unknown as Record<string, unknown> & { _id: unknown });
  const scenarioB = serializeScenario(docB as unknown as Record<string, unknown> & { _id: unknown });

  const costA = scenarioA.costAnalysis.cheapestFeasibleCost;
  const costB = scenarioB.costAnalysis.cheapestFeasibleCost;

  return {
    scenarioA,
    scenarioB,
    differences: {
      usersDelta: scenarioB.workload.users - scenarioA.workload.users,
      storageDeltaGb: scenarioB.workload.storageGb - scenarioA.workload.storageGb,
      transferDeltaGb: scenarioB.workload.transferOutGb - scenarioA.workload.transferOutGb,
      peakRpsDelta:
        scenarioB.recommendation.trafficStats.peakRps -
        scenarioA.recommendation.trafficStats.peakRps,
      cheapestCostDelta: costA !== null && costB !== null ? costB - costA : null,
      elasticitySavingsDelta:
        scenarioB.elasticityAnalysis.monthlySavings -
        scenarioA.elasticityAnalysis.monthlySavings,
      slaBreachDelta:
        scenarioB.elasticityAnalysis.slaBreachCount -
        scenarioA.elasticityAnalysis.slaBreachCount,
      sameServiceModel:
        scenarioA.recommendation.serviceModel === scenarioB.recommendation.serviceModel,
      sameDeploymentModel:
        scenarioA.recommendation.deploymentModel ===
        scenarioB.recommendation.deploymentModel,
    },
  };
}
