import { NextResponse } from "next/server";
import { HACKATHON_META } from "@/config/cloudConfig";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Mandatory Hackathon Health Endpoint: GET /health
 * Returns roll_no, problem number, and actual deployment Git commit hash
 * from environment variables (never fabricates a fake commit hash).
 */
export async function GET() {
  const rollNo = process.env.ROLL_NUMBER?.trim() || "NOT_CONFIGURED";
  const commit =
    process.env.GIT_COMMIT_SHA?.trim() ||
    process.env.VERCEL_GIT_COMMIT_SHA?.trim() ||
    "NOT_AVAILABLE";

  return NextResponse.json(
    {
      roll_no: rollNo,
      problem: HACKATHON_META.problemNumber,
      commit,
    },
    { status: 200 }
  );
}
