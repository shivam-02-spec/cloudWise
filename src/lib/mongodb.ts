import mongoose from "mongoose";

/**
 * Custom error thrown when MONGODB_URI is not configured or unreachable.
 * API routes catch this and return HTTP 503 with a helpful message instead
 * of exposing credentials or crashing stateless endpoints like /api/estimate.
 */
export class DatabaseUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DatabaseUnavailableError";
  }
}

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  // eslint-disable-next-line no-var
  var __cloudwiseMongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = global.__cloudwiseMongooseCache ?? {
  conn: null,
  promise: null,
};
global.__cloudwiseMongooseCache = cached;

const PLACEHOLDER_URI_PATTERN = /<(YOUR_DB_PASSWORD|db_password|password)>/i;

/** Returns true if MONGODB_URI is set and does not still contain a placeholder password. */
export function isMongoConfigured(): boolean {
  const uri = process.env.MONGODB_URI?.trim() ?? "";
  return uri.length > 0 && !PLACEHOLDER_URI_PATTERN.test(uri);
}

/**
 * Returns a specific reason when MONGODB_URI is unusable, or null when ready.
 */
export function getMongoConfigIssue(): string | null {
  const uri = process.env.MONGODB_URI?.trim() ?? "";
  if (!uri) {
    return "MongoDB is not configured. Set MONGODB_URI in your .env.local (or Vercel environment variables) to save and load scenarios.";
  }
  if (PLACEHOLDER_URI_PATTERN.test(uri)) {
    return "MONGODB_URI still contains a placeholder password. Replace <YOUR_DB_PASSWORD> in .env.local with your actual MongoDB Atlas database user password.";
  }
  return null;
}

/**
 * Connects to MongoDB Atlas M0 using Mongoose with global connection reuse.
 * Prevents creating a new socket pool on every hot reload or serverless call.
 */
export async function connectToDatabase(): Promise<typeof mongoose> {
  const configIssue = getMongoConfigIssue();
  if (configIssue) {
    throw new DatabaseUnavailableError(configIssue);
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    const uri = process.env.MONGODB_URI!.trim();
    cached.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
        maxPoolSize: 10, // Safe for MongoDB Atlas M0 connection limits
        serverSelectionTimeoutMS: 8000,
        socketTimeoutMS: 20000,
      })
      .then((instance) => instance)
      .catch((error: unknown) => {
        // Reset cached promise so future requests can retry connecting.
        cached.promise = null;
        const rawMsg =
          error instanceof Error ? error.message : "Unknown connection failure";
        const safeMsg = rawMsg.replace(/mongodb(\+srv)?:\/\/\S+/gi, "[redacted-uri]");
        if (/bad auth|authentication failed/i.test(safeMsg)) {
          throw new DatabaseUnavailableError(
            `MongoDB Atlas authentication failed. Verify the username and password (URL-encode special characters) in .env.local. (${safeMsg})`
          );
        }
        if (/ECONNREFUSED|ENOTFOUND|querySrv|timed out|whitelist|IP/i.test(safeMsg)) {
          throw new DatabaseUnavailableError(
            `Unable to reach MongoDB Atlas. Check your internet connection and Atlas Network Access IP allowlist. (${safeMsg})`
          );
        }
        throw new DatabaseUnavailableError(
          `Unable to connect to MongoDB Atlas. Please verify your MONGODB_URI and IP access list. (${safeMsg})`
        );
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

/** Returns human-readable connection status without exposing credentials. */
export function getDatabaseStatus(): {
  configured: boolean;
  readyState: number;
  stateLabel: string;
} {
  const states: Record<number, string> = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };
  const readyState = mongoose.connection.readyState;
  return {
    configured: isMongoConfigured(),
    readyState,
    stateLabel: states[readyState] ?? "unknown",
  };
}
