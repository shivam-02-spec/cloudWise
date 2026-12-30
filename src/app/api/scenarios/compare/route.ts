import { NextResponse } from "next/server";
import { DatabaseUnavailableError } from "@/lib/mongodb";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import {
  compareScenarios,
  InvalidScenarioIdError,
  ScenarioNotFoundError,
} from "@/services/scenarioService";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/scenarios/compare?a=<id1>&b=<id2>
 * Compares two saved scenarios directly from MongoDB Atlas.
 */
export async function GET(request: Request) {
  const limitCheck = checkRateLimit(`compare:${getClientIp(request)}`, 90, 60_000);
  if (!limitCheck.allowed) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  const { searchParams } = new URL(request.url);
  const idA = searchParams.get("a")?.trim() ?? "";
  const idB = searchParams.get("b")?.trim() ?? "";

  if (!idA || !idB) {
    return NextResponse.json(
      { error: "Both query parameters 'a' and 'b' (scenario IDs) are required." },
      { status: 400 }
    );
  }

  try {
    const comparison = await compareScenarios(idA, idB);
    return NextResponse.json(comparison, { status: 200 });
  } catch (error) {
    if (error instanceof InvalidScenarioIdError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof ScenarioNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof DatabaseUnavailableError) {
      return NextResponse.json(
        { error: error.message, code: "DATABASE_UNAVAILABLE" },
        { status: 503 }
      );
    }
    console.error("[GET /api/scenarios/compare] Error:", error);
    return NextResponse.json(
      { error: "Failed to compare scenarios." },
      { status: 500 }
    );
  }
}
