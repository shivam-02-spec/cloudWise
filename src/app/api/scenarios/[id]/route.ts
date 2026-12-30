import { NextResponse } from "next/server";
import { DatabaseUnavailableError } from "@/lib/mongodb";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import {
  deleteScenarioById,
  getScenarioById,
  InvalidScenarioIdError,
  ScenarioNotFoundError,
} from "@/services/scenarioService";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** GET /api/scenarios/[id] — Fetches one saved scenario from MongoDB. */
export async function GET(request: Request, context: RouteContext) {
  const limitCheck = checkRateLimit(`scenario-get:${getClientIp(request)}`, 120, 60_000);
  if (!limitCheck.allowed) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  const { id } = await context.params;

  try {
    const scenario = await getScenarioById(id);
    return NextResponse.json({ scenario }, { status: 200 });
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
    console.error("[GET /api/scenarios/[id]] Error:", error);
    return NextResponse.json({ error: "Failed to retrieve scenario." }, { status: 500 });
  }
}

/** DELETE /api/scenarios/[id] — Removes a saved scenario from MongoDB. */
export async function DELETE(request: Request, context: RouteContext) {
  const limitCheck = checkRateLimit(`scenario-del:${getClientIp(request)}`, 40, 60_000);
  if (!limitCheck.allowed) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  const { id } = await context.params;

  try {
    const deleted = await deleteScenarioById(id);
    return NextResponse.json(
      { deleted: true, id: deleted.id, applicationName: deleted.applicationName },
      { status: 200 }
    );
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
    console.error("[DELETE /api/scenarios/[id]] Error:", error);
    return NextResponse.json({ error: "Failed to delete scenario." }, { status: 500 });
  }
}
