"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Database,
  ExternalLink,
  GitCompareArrows,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import {
  AlertBanner,
  Badge,
  Card,
  EmptyState,
  LoadingState,
  PageHeader,
} from "@/components/common/UiPrimitives";
import { formatDateTime, formatINR } from "@/lib/utils";
import type { SavedScenario } from "@/types";

export default function ScenariosPage() {
  const [scenarios, setScenarios] = useState<SavedScenario[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchScenarios = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/scenarios?limit=100");
      const json = await response.json();
      if (!response.ok) {
        setError(json.error ?? "Failed to fetch scenarios from MongoDB.");
        setScenarios([]);
      } else {
        setScenarios(json.scenarios ?? []);
      }
    } catch {
      setError("Network error while fetching /api/scenarios.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchScenarios();
  }, [fetchScenarios]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return scenarios;
    return scenarios.filter(
      (s) =>
        s.applicationName.toLowerCase().includes(q) ||
        s.recommendation.serviceModel.toLowerCase().includes(q) ||
        s.recommendation.deploymentModel.toLowerCase().includes(q)
    );
  }, [scenarios, search]);

  async function handleDelete(id: string, name: string) {
    const confirmed = window.confirm(
      `Delete saved scenario "${name}" permanently from MongoDB?`
    );
    if (!confirmed) return;

    setDeletingId(id);
    setError(null);
    try {
      const response = await fetch(`/api/scenarios/${id}`, { method: "DELETE" });
      const json = await response.json();
      if (!response.ok) {
        setError(json.error ?? "Failed to delete scenario.");
      } else {
        setScenarios((prev) => prev.filter((s) => s.id !== id));
      }
    } catch {
      setError("Network error while deleting scenario.");
    } finally {
      setDeletingId(null);
    }
  }

  async function copyShareUrl(id: string) {
    const url = `${window.location.origin}/scenario/${id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      window.prompt("Copy this shareable URL:", url);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Saved Scenarios"
        description="Persistent workload analyses stored in MongoDB Atlas M0. Every scenario has a unique shareable URL that loads directly from the database."
        actions={
          <>
            <button
              type="button"
              onClick={fetchScenarios}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
            <Link
              href="/compare"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <GitCompareArrows className="h-3.5 w-3.5" />
              Compare Two
            </Link>
            <Link
              href="/workload"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-3.5 w-3.5" />
              New Scenario
            </Link>
          </>
        }
      />

      {error && (
        <AlertBanner
          variant="warning"
          title="MongoDB Atlas Notice"
          message={error}
        />
      )}

      {!loading && scenarios.length > 0 && (
        <div className="relative max-w-sm">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            placeholder="Filter by name, service, or deployment..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
      )}

      {loading ? (
        <LoadingState message="Fetching saved scenarios from MongoDB Atlas..." />
      ) : scenarios.length === 0 && !error ? (
        <EmptyState
          icon={<Database className="h-6 w-6" />}
          title="No scenarios saved yet"
          description="Create a workload analysis and click 'Calculate & Save to MongoDB' to store it permanently and get a shareable link."
          action={
            <Link
              href="/workload"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Analyse First Workload
            </Link>
          }
        />
      ) : filtered.length === 0 && scenarios.length > 0 ? (
        <EmptyState
          icon={<Search className="h-6 w-6" />}
          title="No matching scenarios"
          description={`No saved scenarios match "${search}".`}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((sc) => (
            <Card key={sc.id} className="p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={`/scenario/${sc.id}`}
                      className="text-base font-bold text-slate-900 hover:text-blue-700 transition-colors line-clamp-1"
                    >
                      {sc.applicationName}
                    </Link>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Created {formatDateTime(sc.createdAt)} · ID:{" "}
                      <code className="text-[11px] bg-slate-100 px-1 rounded">
                        {sc.id.slice(-8)}
                      </code>
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs text-slate-500">Cheapest</p>
                    <p className="text-base font-bold text-emerald-700 tabular-nums">
                      {sc.costAnalysis.cheapestFeasibleCost !== null
                        ? `${formatINR(sc.costAnalysis.cheapestFeasibleCost)}/mo`
                        : "N/A"}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Badge variant="blue">{sc.recommendation.serviceModel}</Badge>
                  <Badge variant="navy">{sc.recommendation.deploymentModel}</Badge>
                  <Badge variant="neutral">
                    {sc.workload.users.toLocaleString("en-IN")} users
                  </Badge>
                  <Badge variant="neutral">
                    Peak {sc.recommendation.trafficStats.peakRps} RPS
                  </Badge>
                  <Badge
                    variant={
                      sc.elasticityAnalysis.slaBreachCount > 0 ? "amber" : "green"
                    }
                  >
                    {sc.elasticityAnalysis.slaBreachCount} SLA breach hr(s)
                  </Badge>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/scenario/${sc.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open
                  </Link>
                  <button
                    type="button"
                    onClick={() => copyShareUrl(sc.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    {copiedId === sc.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> Share Link
                      </>
                    )}
                  </button>
                  <Link
                    href={`/compare?a=${sc.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <GitCompareArrows className="h-3.5 w-3.5" />
                    Compare
                  </Link>
                </div>

                <button
                  type="button"
                  disabled={deletingId === sc.id}
                  onClick={() => handleDelete(sc.id, sc.applicationName)}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {deletingId === sc.id ? "Deleting..." : "Delete"}
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
