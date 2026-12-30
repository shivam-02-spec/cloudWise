"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { GitCompareArrows, Plus } from "lucide-react";
import {
  AlertBanner,
  Badge,
  Card,
  EmptyState,
  LoadingState,
  PageHeader,
} from "@/components/common/UiPrimitives";
import { formatINR, formatPercent } from "@/lib/utils";
import type { SavedScenario } from "@/types";

interface ComparisonPayload {
  scenarioA: SavedScenario;
  scenarioB: SavedScenario;
  differences: {
    usersDelta: number;
    storageDeltaGb: number;
    transferDeltaGb: number;
    peakRpsDelta: number;
    cheapestCostDelta: number | null;
    elasticitySavingsDelta: number;
    slaBreachDelta: number;
    sameServiceModel: boolean;
    sameDeploymentModel: boolean;
  };
}

function CompareContent() {
  const searchParams = useSearchParams();
  const initialA = searchParams.get("a") ?? "";
  const initialB = searchParams.get("b") ?? "";

  const [scenarios, setScenarios] = useState<SavedScenario[]>([]);
  const [idA, setIdA] = useState(initialA);
  const [idB, setIdB] = useState(initialB);
  const [comparison, setComparison] = useState<ComparisonPayload | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [comparing, setComparing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/scenarios?limit=100")
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          setError(json.error ?? "Database unavailable.");
        } else {
          const list: SavedScenario[] = json.scenarios ?? [];
          setScenarios(list);
          if (!initialA && list[0]) setIdA(list[0].id);
          if (!initialB && list[1]) setIdB(list[1].id);
        }
      })
      .catch(() => setError("Could not reach /api/scenarios."))
      .finally(() => setLoadingList(false));
  }, [initialA, initialB]);

  async function runCompare(a: string, b: string) {
    if (!a || !b) {
      setError("Select two saved scenarios to compare.");
      return;
    }
    setComparing(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/scenarios/compare?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}`
      );
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Comparison failed.");
        setComparison(null);
      } else {
        setComparison(json);
      }
    } catch {
      setError("Network error while calling /api/scenarios/compare.");
    } finally {
      setComparing(false);
    }
  }

  useEffect(() => {
    if (idA && idB && scenarios.length >= 2) {
      runCompare(idA, idB);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idA, idB, scenarios.length]);

  const formatDelta = (num: number, suffix = "", isMoney = false) => {
    if (num === 0) return "No change";
    const sign = num > 0 ? "+" : "";
    if (isMoney) return `${sign}${formatINR(num)}${suffix}`;
    return `${sign}${num.toLocaleString("en-IN")}${suffix}`;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Compare Scenarios"
        description="Select any two saved MongoDB scenarios to inspect their recommendations, costs, capacity requirements, SLA breaches, and elasticity savings side-by-side."
      />

      {error && <AlertBanner variant="warning" message={error} />}

      {loadingList ? (
        <LoadingState message="Loading saved scenarios..." />
      ) : scenarios.length < 2 && !error ? (
        <EmptyState
          icon={<GitCompareArrows className="h-6 w-6" />}
          title="Need at least two saved scenarios"
          description="Save two workload scenarios to MongoDB Atlas so you can compare them side-by-side."
          action={
            <Link
              href="/workload"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Create Scenario
            </Link>
          }
        />
      ) : (
        <>
          <Card className="p-5">
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr_auto] gap-4 items-end">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">
                  Scenario A (Baseline)
                </label>
                <select
                  value={idA}
                  onChange={(e) => setIdA(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                >
                  <option value="">Choose Scenario A...</option>
                  {scenarios.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.applicationName} ({s.recommendation.serviceModel})
                    </option>
                  ))}
                </select>
              </div>

              <div className="hidden md:flex items-center justify-center pb-2 text-slate-400">
                <GitCompareArrows className="h-5 w-5" />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">
                  Scenario B (Target)
                </label>
                <select
                  value={idB}
                  onChange={(e) => setIdB(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                >
                  <option value="">Choose Scenario B...</option>
                  {scenarios.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.applicationName} ({s.recommendation.serviceModel})
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                disabled={comparing || !idA || !idB}
                onClick={() => runCompare(idA, idB)}
                className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {comparing ? "Comparing..." : "Compare"}
              </button>
            </div>
          </Card>

          {comparison && (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-900 text-white text-xs uppercase tracking-wide">
                    <tr>
                      <th className="px-5 py-3.5 w-56">Metric</th>
                      <th className="px-4 py-3.5">
                        {comparison.scenarioA.applicationName}
                      </th>
                      <th className="px-4 py-3.5">
                        {comparison.scenarioB.applicationName}
                      </th>
                      <th className="px-4 py-3.5">Difference (B − A)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr className="bg-slate-50 font-semibold text-xs uppercase text-slate-500">
                      <td colSpan={4} className="px-5 py-2">
                        Requirements &amp; Recommendations
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 font-medium">Users</td>
                      <td className="px-4 py-3 tabular-nums">
                        {comparison.scenarioA.workload.users.toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {comparison.scenarioB.workload.users.toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums text-slate-600">
                        {formatDelta(comparison.differences.usersDelta)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 font-medium">Storage / Transfer</td>
                      <td className="px-4 py-3 tabular-nums text-xs">
                        {comparison.scenarioA.workload.storageGb} GB /{" "}
                        {comparison.scenarioA.workload.transferOutGb} GB
                      </td>
                      <td className="px-4 py-3 tabular-nums text-xs">
                        {comparison.scenarioB.workload.storageGb} GB /{" "}
                        {comparison.scenarioB.workload.transferOutGb} GB
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums text-slate-600">
                        {formatDelta(comparison.differences.storageDeltaGb, " GB")} /{" "}
                        {formatDelta(comparison.differences.transferDeltaGb, " GB")}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 font-medium">Peak Traffic</td>
                      <td className="px-4 py-3 tabular-nums">
                        {comparison.scenarioA.recommendation.trafficStats.peakRps} RPS
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {comparison.scenarioB.recommendation.trafficStats.peakRps} RPS
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums text-slate-600">
                        {formatDelta(comparison.differences.peakRpsDelta, " RPS")}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 font-medium">Service Model</td>
                      <td className="px-4 py-3">
                        <Badge variant="blue">
                          {comparison.scenarioA.recommendation.serviceModel}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="blue">
                          {comparison.scenarioB.recommendation.serviceModel}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {comparison.differences.sameServiceModel ? "Same" : "Changed"}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 font-medium">Deployment Model</td>
                      <td className="px-4 py-3">
                        <Badge variant="navy">
                          {comparison.scenarioA.recommendation.deploymentModel}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="navy">
                          {comparison.scenarioB.recommendation.deploymentModel}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {comparison.differences.sameDeploymentModel ? "Same" : "Changed"}
                      </td>
                    </tr>

                    <tr className="bg-slate-50 font-semibold text-xs uppercase text-slate-500">
                      <td colSpan={4} className="px-5 py-2">
                        Monthly Cost Comparison (All 5 Options)
                      </td>
                    </tr>
                    {comparison.scenarioA.costAnalysis.options.map((optA, idx) => {
                      const optB = comparison.scenarioB.costAnalysis.options[idx]!;
                      return (
                        <tr key={optA.id}>
                          <td className="px-5 py-3 font-medium">{optA.name}</td>
                          <td className="px-4 py-3 tabular-nums">
                            {formatINR(optA.totalMonthlyCost)}
                            {!optA.feasible && (
                              <span className="ml-1.5 text-[10px] text-red-600 font-semibold">
                                (Infeasible)
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            {formatINR(optB.totalMonthlyCost)}
                            {!optB.feasible && (
                              <span className="ml-1.5 text-[10px] text-red-600 font-semibold">
                                (Infeasible)
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs tabular-nums text-slate-600">
                            {formatDelta(
                              optB.totalMonthlyCost - optA.totalMonthlyCost,
                              "",
                              true
                            )}
                          </td>
                        </tr>
                      );
                    })}

                    <tr className="bg-slate-50 font-semibold text-xs uppercase text-slate-500">
                      <td colSpan={4} className="px-5 py-2">
                        Elasticity &amp; Scaling Metrics
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 font-medium">Fixed Peak Instances (PaaS)</td>
                      <td className="px-4 py-3 tabular-nums">
                        {comparison.scenarioA.elasticityAnalysis.fixedProvisionedInstances}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {comparison.scenarioB.elasticityAnalysis.fixedProvisionedInstances}
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums text-slate-600">
                        {formatDelta(
                          comparison.scenarioB.elasticityAnalysis
                            .fixedProvisionedInstances -
                            comparison.scenarioA.elasticityAnalysis
                              .fixedProvisionedInstances
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 font-medium">Elasticity Monthly Savings</td>
                      <td className="px-4 py-3 tabular-nums">
                        {formatINR(
                          comparison.scenarioA.elasticityAnalysis.monthlySavings
                        )}{" "}
                        ({formatPercent(comparison.scenarioA.elasticityAnalysis.savingsPercent)})
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {formatINR(
                          comparison.scenarioB.elasticityAnalysis.monthlySavings
                        )}{" "}
                        ({formatPercent(comparison.scenarioB.elasticityAnalysis.savingsPercent)})
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums text-slate-600">
                        {formatDelta(
                          comparison.differences.elasticitySavingsDelta,
                          "",
                          true
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 font-medium">SLA Breach Hours</td>
                      <td className="px-4 py-3 tabular-nums">
                        {comparison.scenarioA.elasticityAnalysis.slaBreachCount} hr(s)
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {comparison.scenarioB.elasticityAnalysis.slaBreachCount} hr(s)
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums text-slate-600">
                        {formatDelta(comparison.differences.slaBreachDelta, " hr(s)")}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

export default function ComparePage() {
  return (
    <Suspense fallback={<LoadingState message="Preparing scenario comparator..." />}>
      <CompareContent />
    </Suspense>
  );
}
