import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { runCompleteEstimate } from "@/services/estimateService";
import { validateWorkloadInput } from "@/validators/workloadValidator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/estimate
 * Stateless calculation endpoint — works even when MongoDB is offline.
 * Validates workload JSON, computes recommendation, 5-option cost breakdown,
 * Mixed Cloud plan, Break-Even analysis, and 24-hour Elasticity simulation.
 */
export async function POST(request: Request) {
  const limit = checkRateLimit(`estimate:${getClientIp(request)}`, 90, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many estimation requests. Please wait a moment and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.resetAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Malformed JSON body. Please send valid JSON." },
      { status: 400 }
    );
  }

  const validation = validateWorkloadInput(body);
  if (!validation.valid || !validation.data) {
    return NextResponse.json(
      {
        error: "Validation failed. Please check the highlighted fields.",
        details: validation.errors,
      },
      { status: 400 }
    );
  }

  try {
    const result = runCompleteEstimate(validation.data);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("[POST /api/estimate] Unexpected error:", error);
    return NextResponse.json(
      { error: "An internal error occurred while computing the estimate." },
      { status: 500 }
    );
  }
}
