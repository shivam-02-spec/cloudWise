import mongoose, { Schema, type Document, type Model } from "mongoose";
import { INPUT_LIMITS, SYSTEM_PARAMS } from "@/config/cloudConfig";
import type {
  CostAnalysisResult,
  ElasticityAnalysisResult,
  NormalizedWorkloadInput,
  RecommendationResult,
} from "@/types";

export interface ScenarioDocument extends Document {
  applicationName: string;
  workload: NormalizedWorkloadInput;
  trafficCurve: number[];
  recommendation: RecommendationResult;
  costAnalysis: CostAnalysisResult;
  elasticityAnalysis: ElasticityAnalysisResult;
  createdAt: Date;
  updatedAt: Date;
}

const ScenarioSchema = new Schema<ScenarioDocument>(
  {
    applicationName: {
      type: String,
      required: [true, "Application name is required."],
      trim: true,
      minlength: INPUT_LIMITS.minAppNameLength,
      maxlength: INPUT_LIMITS.maxAppNameLength,
    },
    workload: {
      type: Schema.Types.Mixed,
      required: [true, "Workload input object is required."],
    },
    trafficCurve: {
      type: [Number],
      required: [true, "Traffic curve is required."],
      validate: {
        validator(arr: number[]) {
          return (
            Array.isArray(arr) &&
            arr.length === SYSTEM_PARAMS.trafficHours &&
            arr.every(
              (n) =>
                typeof n === "number" &&
                Number.isFinite(n) &&
                n >= INPUT_LIMITS.minRps &&
                n <= INPUT_LIMITS.maxRps
            )
          );
        },
        message: `Traffic curve must contain exactly ${SYSTEM_PARAMS.trafficHours} non-negative numbers.`,
      },
    },
    recommendation: {
      type: Schema.Types.Mixed,
      required: [true, "Recommendation analysis is required."],
    },
    costAnalysis: {
      type: Schema.Types.Mixed,
      required: [true, "Cost analysis is required."],
    },
    elasticityAnalysis: {
      type: Schema.Types.Mixed,
      required: [true, "Elasticity analysis is required."],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Indexes for fast recent-scenario listing and search.
ScenarioSchema.index({ createdAt: -1 });
ScenarioSchema.index({ applicationName: 1 });

export const ScenarioModel: Model<ScenarioDocument> =
  (mongoose.models.Scenario as Model<ScenarioDocument> | undefined) ??
  mongoose.model<ScenarioDocument>("Scenario", ScenarioSchema);
