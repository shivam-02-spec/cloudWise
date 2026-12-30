import { NextResponse } from "next/server";
import { HACKATHON_META } from "@/config/cloudConfig";
import {
  connectToDatabase,
  getDatabaseStatus,
  getMongoConfigIssue,
} from "@/lib/mongodb";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Extended API health endpoint: GET /api/health
 * Reports application metadata and live MongoDB Atlas connectivity status.
 */
export async function GET() {
  const rollNo = process.env.ROLL_NUMBER?.trim() || "NOT_CONFIGURED";
  const commit =
    process.env.GIT_COMMIT_SHA?.trim() ||
    process.env.VERCEL_GIT_COMMIT_SHA?.trim() ||
    "NOT_AVAILABLE";

  let dbOk = false;
  const configIssue = getMongoConfigIssue();
  let dbMessage = configIssue ?? "Checking MongoDB Atlas connection...";

  if (!configIssue) {
    try {
      await connectToDatabase();
      dbOk = true;
      dbMessage = "Connected to MongoDB Atlas.";
    } catch (error) {
      dbOk = false;
      dbMessage =
        error instanceof Error ? error.message : "Database connection failed.";
    }
  }

  const dbStatus = getDatabaseStatus();

  return NextResponse.json(
    {
      status: dbOk ? "ok" : "degraded",
      roll_no: rollNo,
      problem: HACKATHON_META.problemNumber,
      commit,
      database: {
        configured: dbStatus.configured,
        connected: dbOk,
        state: dbStatus.stateLabel,
        message: dbMessage,
      },
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
