import { NextResponse } from "next/server";
import { DatabaseUnavailableError } from "@/lib/mongodb";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { createScenario, listScenarios } from "@/services/scenarioService";
import { validateWorkloadInput } from "@/validators/workloadValidator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/scenarios — Retrieves saved scenarios from MongoDB Atlas. */
export async function GET(request: Request) {
  const limitCheck = checkRateLimit(`scenarios-get:${getClientIp(request)}`, 120, 60_000);
  if (!limitCheck.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429, headers: { "Retry-After": String(limitCheck.resetAfterSeconds) } }
    );
  }

  const { searchParams } = new URL(request.url);
  const limitParam = Number(searchParams.get("limit") ?? "50");
  const limit = Number.isFinite(limitParam) && limitParam > 0 ? limitParam : 50;

  try {
    const scenarios = await listScenarios(limit);
    return NextResponse.json(
      { scenarios, count: scenarios.length },
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof DatabaseUnavailableError) {
      return NextResponse.json(
        { error: error.message, code: "DATABASE_UNAVAILABLE" },
        { status: 503 }
      );
    }
    console.error("[GET /api/scenarios] Error:", error);
    return NextResponse.json(
      { error: "Failed to retrieve scenarios from database." },
      { status: 500 }
    );
  }
}

/** POST /api/scenarios — Validates workload, recalculates on server, saves to MongoDB. */
export async function POST(request: Request) {
  const limitCheck = checkRateLimit(`scenarios-post:${getClientIp(request)}`, 30, 60_000);
  if (!limitCheck.allowed) {
    return NextResponse.json(
      { error: "Too many save requests. Please wait before saving again." },
      { status: 429, headers: { "Retry-After": String(limitCheck.resetAfterSeconds) } }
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
        error: "Validation failed. Please fix the input errors before saving.",
        details: validation.errors,
      },
      { status: 400 }
    );
  }

  try {
    const saved = await createScenario(validation.data);
    return NextResponse.json({ scenario: saved }, { status: 201 });
  } catch (error) {
    if (error instanceof DatabaseUnavailableError) {
      return NextResponse.json(
        { error: error.message, code: "DATABASE_UNAVAILABLE" },
        { status: 503 }
      );
    }
    console.error("[POST /api/scenarios] Error:", error);
    return NextResponse.json(
      { error: "Failed to save scenario to database." },
      { status: 500 }
    );
  }
}
