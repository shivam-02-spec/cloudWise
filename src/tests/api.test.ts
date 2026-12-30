import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET as getHealth } from "@/app/health/route";
import { POST as postEstimate } from "@/app/api/estimate/route";
import { GET as getScenarioByIdRoute, DELETE as deleteScenarioByIdRoute } from "@/app/api/scenarios/[id]/route";

// Mock scenario service for isolated API contract testing without live Atlas credentials
vi.mock("@/services/scenarioService", async () => {
  const actual = await vi.importActual<typeof import("@/services/scenarioService")>(
    "@/services/scenarioService"
  );
  return {
    ...actual,
    getScenarioById: vi.fn(),
    deleteScenarioById: vi.fn(),
  };
});

import * as scenarioService from "@/services/scenarioService";

const validWorkload = {
  applicationName: "API Test App",
  users: 300,
  storageGb: 120,
  transferOutGb: 250,
  osControlRequired: false,
  dataOnCampus: false,
  applicationType: "deploy",
  trafficCurve: Array(24).fill(90),
};

describe("REST API Handlers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("GET /health returns roll_no, problem: 2, and commit", async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toHaveProperty("roll_no");
    expect(json.problem).toBe(2);
    expect(json).toHaveProperty("commit");
  });

  it("POST /api/estimate returns complete calculation for valid workload", async () => {
    const req = new Request("http://localhost/api/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(validWorkload),
    });
    const res = await postEstimate(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.recommendation.serviceModel).toBe("PaaS");
    expect(json.costAnalysis.options).toHaveLength(5);
    expect(json.elasticityAnalysis.hourlyData).toHaveLength(24);
  });

  it("POST /api/estimate returns 400 on invalid workload JSON", async () => {
    const req = new Request("http://localhost/api/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ applicationName: "X", users: -10 }),
    });
    const res = await postEstimate(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.details).toBeDefined();
  });

  it("POST /api/estimate returns 400 on malformed JSON", async () => {
    const req = new Request("http://localhost/api/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json",
    });
    const res = await postEstimate(req);
    expect(res.status).toBe(400);
  });

  it("GET /api/scenarios/[id] returns 400 for invalid ObjectId format", async () => {
    vi.mocked(scenarioService.getScenarioById).mockRejectedValueOnce(
      new scenarioService.InvalidScenarioIdError("bad-id")
    );
    const res = await getScenarioByIdRoute(
      new Request("http://localhost/api/scenarios/bad-id"),
      { params: Promise.resolve({ id: "bad-id" }) }
    );
    expect(res.status).toBe(400);
  });

  it("GET /api/scenarios/[id] returns 404 when scenario does not exist", async () => {
    const missingId = "507f1f77bcf86cd799439011";
    vi.mocked(scenarioService.getScenarioById).mockRejectedValueOnce(
      new scenarioService.ScenarioNotFoundError(missingId)
    );
    const res = await getScenarioByIdRoute(
      new Request(`http://localhost/api/scenarios/${missingId}`),
      { params: Promise.resolve({ id: missingId }) }
    );
    expect(res.status).toBe(404);
  });

  it("DELETE /api/scenarios/[id] deletes scenario cleanly", async () => {
    const id = "507f1f77bcf86cd799439011";
    vi.mocked(scenarioService.deleteScenarioById).mockResolvedValueOnce({
      id,
      applicationName: "Deleted App",
    } as never);
    const res = await deleteScenarioByIdRoute(
      new Request(`http://localhost/api/scenarios/${id}`, { method: "DELETE" }),
      { params: Promise.resolve({ id }) }
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.deleted).toBe(true);
    expect(json.id).toBe(id);
  });
});
