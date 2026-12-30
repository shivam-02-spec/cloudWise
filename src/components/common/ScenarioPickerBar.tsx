"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Database, Play, SlidersHorizontal } from "lucide-react";
import { TRAFFIC_TEMPLATES } from "@/config/cloudConfig";
import { useEstimate } from "@/components/common/EstimateContext";
import { Card } from "@/components/common/UiPrimitives";
import type { SavedScenario } from "@/types";

/**
 * Displayed when an analysis page has no active workload in memory yet,
 * letting the user load a saved scenario from MongoDB or run an illustrative
 * template immediately via POST /api/estimate.
 */
export function ScenarioPickerBar({ pageTitle }: { pageTitle: string }) {
  const { activeEstimate, activeScenarioId, setActiveEstimate, loadScenarioAsActive } =
    useEstimate();
  const [scenarios, setScenarios] = useState<SavedScenario[]>([]);
  const [loadingTemplate, setLoadingTemplate] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    fetch("/api/scenarios?limit=10")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (mounted && data?.scenarios) {
          setScenarios(data.scenarios);
        }
      })
      .catch(() => {
        // Silently ignore when MongoDB is not configured on this view.
      });
    return () => {
      mounted = false;
    };
  }, []);

  async function runTemplate(templateId: "college-erp" | "food-delivery") {
    const tpl = TRAFFIC_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    setLoadingTemplate(templateId);
    setError(null);
    try {
      const response = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicationName: `${tpl.name} (Template)`,
          ...tpl.suggestedDefaults,
          trafficCurve: [...tpl.curve],
        }),
      });
      const json = await response.json();
      if (!response.ok) {
        setError(json.error ?? "Could not run template estimate.");
      } else {
        setActiveEstimate(json, null);
      }
    } catch {
      setError("Network error while calling POST /api/estimate.");
    } finally {
      setLoadingTemplate(null);
    }
  }

  if (activeEstimate) {
    return (
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2 text-slate-700">
          <span className="font-semibold text-blue-900">Active Workload:</span>
          <span className="font-medium text-slate-900">
            {activeEstimate.workload.applicationName}
          </span>
          <span className="text-slate-400">•</span>
          <span>{activeEstimate.workload.users.toLocaleString("en-IN")} users</span>
          <span className="text-slate-400">•</span>
          <span>Peak {activeEstimate.recommendation.trafficStats.peakRps} RPS</span>
          {activeScenarioId && (
            <Link
              href={`/scenario/${activeScenarioId}`}
              className="ml-1 inline-flex items-center gap-1 rounded bg-white border border-blue-200 px-2 py-0.5 font-medium text-blue-700 hover:bg-blue-50"
            >
              <Database className="h-3 w-3" />
              Saved ID
            </Link>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/workload"
            className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Edit Workload
          </Link>
        </div>
      </div>
    );
  }

  return (
    <Card className="p-6 sm:p-8 text-center">
      <div className="mx-auto max-w-xl space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
          <SlidersHorizontal className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-semibold text-slate-900">
          No active workload loaded for {pageTitle}
        </h2>
        <p className="text-sm text-slate-600">
          Enter your own workload details, run an illustrative template through{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
            POST /api/estimate
          </code>
          , or pick a saved scenario from MongoDB.
        </p>

        {error && (
          <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <Link
            href="/workload"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Open Workload Form
          </Link>
          {TRAFFIC_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              disabled={loadingTemplate !== null}
              onClick={() => runTemplate(tpl.id)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors"
            >
              <Play className="h-3.5 w-3.5 text-blue-600" />
              {loadingTemplate === tpl.id
                ? "Calculating..."
                : `Try ${tpl.name} (${tpl.label})`}
            </button>
          ))}
        </div>

        {scenarios.length > 0 && (
          <div className="pt-4 border-t border-slate-100 text-left">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
              Or load a saved MongoDB scenario
            </p>
            <div className="flex flex-wrap gap-2">
              {scenarios.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => loadScenarioAsActive(sc)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-blue-50 hover:border-blue-200 transition-colors"
                >
                  <Database className="h-3 w-3 text-blue-600" />
                  {sc.applicationName}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
