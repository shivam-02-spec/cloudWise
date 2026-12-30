import { INPUT_LIMITS, SYSTEM_PARAMS } from "@/config/cloudConfig";
import type {
  ApplicationType,
  NormalizedWorkloadInput,
} from "@/types";

export interface ValidationResult<T> {
  valid: boolean;
  data?: T;
  errors: Record<string, string>;
}

/**
 * Checks whether a value is a finite number (rejects NaN, Infinity, strings, booleans).
 */
function parseFiniteNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return null;
}

/**
 * Shared workload validator used by BOTH the frontend form and REST APIs.
 * Keeps validation rules consistent and easy to follow without extra libraries.
 */
export function validateWorkloadInput(
  raw: unknown
): ValidationResult<NormalizedWorkloadInput> {
  const errors: Record<string, string> = {};

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      valid: false,
      errors: { _root: "Request body must be a JSON object." },
    };
  }

  const input = raw as Record<string, unknown>;

  // 1. Application Name
  const rawName = typeof input.applicationName === "string" ? input.applicationName.trim() : "";
  if (rawName.length < INPUT_LIMITS.minAppNameLength) {
    errors.applicationName = `Application name must be at least ${INPUT_LIMITS.minAppNameLength} characters.`;
  } else if (rawName.length > INPUT_LIMITS.maxAppNameLength) {
    errors.applicationName = `Application name cannot exceed ${INPUT_LIMITS.maxAppNameLength} characters.`;
  }

  // 2. Number of Users
  const users = parseFiniteNumber(input.users);
  if (users === null) {
    errors.users = "Number of users must be a valid number.";
  } else if (!Number.isInteger(users)) {
    errors.users = "Number of users must be a whole number.";
  } else if (users < INPUT_LIMITS.minUsers || users > INPUT_LIMITS.maxUsers) {
    errors.users = `Users must be between ${INPUT_LIMITS.minUsers} and ${INPUT_LIMITS.maxUsers.toLocaleString("en-IN")}.`;
  }

  // 3. Storage GB
  const storageGb = parseFiniteNumber(input.storageGb);
  if (storageGb === null) {
    errors.storageGb = "Storage requirement must be a valid number.";
  } else if (storageGb < INPUT_LIMITS.minStorageGb || storageGb > INPUT_LIMITS.maxStorageGb) {
    errors.storageGb = `Storage must be between ${INPUT_LIMITS.minStorageGb} and ${INPUT_LIMITS.maxStorageGb.toLocaleString("en-IN")} GB.`;
  }

  // 4. Data Transfer Out GB
  const transferOutGb = parseFiniteNumber(input.transferOutGb);
  if (transferOutGb === null) {
    errors.transferOutGb = "Monthly data transfer must be a valid number.";
  } else if (
    transferOutGb < INPUT_LIMITS.minTransferGb ||
    transferOutGb > INPUT_LIMITS.maxTransferGb
  ) {
    errors.transferOutGb = `Data transfer must be between ${INPUT_LIMITS.minTransferGb} and ${INPUT_LIMITS.maxTransferGb.toLocaleString("en-IN")} GB.`;
  }

  // 5. Boolean flags
  if (typeof input.osControlRequired !== "boolean") {
    errors.osControlRequired = "Please specify whether OS-level control is required.";
  }
  if (typeof input.dataOnCampus !== "boolean") {
    errors.dataOnCampus = "Please specify whether data must remain on campus.";
  }

  // Optional flags (default cleanly for API compatibility)
  let applicationType: ApplicationType = "deploy";
  if (input.applicationType !== undefined) {
    if (input.applicationType === "deploy" || input.applicationType === "consume") {
      applicationType = input.applicationType;
    } else {
      errors.applicationType = "Application type must be either 'deploy' or 'consume'.";
    }
  }

  let sharedConsortium = false;
  if (input.sharedConsortium !== undefined) {
    if (typeof input.sharedConsortium === "boolean") {
      sharedConsortium = input.sharedConsortium;
    } else {
      errors.sharedConsortium = "Shared consortium flag must be a boolean.";
    }
  }

  // 6. Traffic Curve — exactly 24 non-negative numbers
  const trafficCurve: number[] = [];
  if (!Array.isArray(input.trafficCurve)) {
    errors.trafficCurve = `Traffic curve must be an array of exactly ${SYSTEM_PARAMS.trafficHours} hourly RPS values.`;
  } else if (input.trafficCurve.length !== SYSTEM_PARAMS.trafficHours) {
    errors.trafficCurve = `Traffic curve must contain exactly ${SYSTEM_PARAMS.trafficHours} values (received ${input.trafficCurve.length}).`;
  } else {
    for (let hour = 0; hour < input.trafficCurve.length; hour++) {
      const value = parseFiniteNumber(input.trafficCurve[hour]);
      if (value === null) {
        errors.trafficCurve = `Traffic value for hour ${String(hour).padStart(2, "0")}:00 must be a valid number.`;
        break;
      }
      if (value < INPUT_LIMITS.minRps || value > INPUT_LIMITS.maxRps) {
        errors.trafficCurve = `Traffic value for hour ${String(hour).padStart(2, "0")}:00 must be between ${INPUT_LIMITS.minRps} and ${INPUT_LIMITS.maxRps.toLocaleString("en-IN")} RPS.`;
        break;
      }
      trafficCurve.push(value);
    }
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      applicationName: rawName,
      users: users as number,
      storageGb: storageGb as number,
      transferOutGb: transferOutGb as number,
      osControlRequired: input.osControlRequired as boolean,
      dataOnCampus: input.dataOnCampus as boolean,
      applicationType,
      sharedConsortium,
      trafficCurve,
    },
    errors: {},
  };
}

/** Validates a 24-character hex MongoDB ObjectId without importing mongoose in client code. */
export function isValidObjectIdFormat(id: string): boolean {
  return /^[a-fA-F0-9]{24}$/.test(id);
}
