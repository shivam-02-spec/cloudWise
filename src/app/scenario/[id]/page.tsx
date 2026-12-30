"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  GitCompareArrows,
  Trash2,
} from "lucide-react";
import { CostAnalysisView } from "@/components/cost/CostAnalysisView";
import { ElasticityView } from "@/components/elasticity/ElasticityView";
import { RecommendationView } from "@/components/recommendations/RecommendationView";
import {
  AlertBanner,
  Badge,
  Card,
  LoadingState,
} from "@/components/common/UiPrimitives";
import { useEstimate } from "@/components/common/EstimateContext";
import { exportEstimateToPdf } from "@/lib/pdfExport";
import { cn, formatDateTime } from "@/lib/utils";
import type { SavedScenario } from "@/types";

type TabId = "recommendation" | "cost" | "elasticity";

export default function ScenarioDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { loadScenarioAsActive } = useEstimate();
  const id = params?.id ?? "";

  const [scenario, setScenario] = useState<SavedScenario | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>("recommendation");
  const [copied, setCopied] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setError(null);

    fetch(`/api/scenarios/${id}`)
      .then(async (res) => {
        const json = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(json.error ?? "Failed to load scenario.");
        } else {
          setScenario(json.scenario);
          loadScenarioAsActive(json.scenario);
        }
      })
      .catch(() => {
        if (active) setError("Network error while loading scenario from MongoDB.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, loadScenarioAsActive]);

  async function handleCopyLink() {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this shareable URL:", url);
    }
  }

  async function handleDelete() {
    if (!scenario) return;
    if (!window.confirm(`Delete "${scenario.applicationName}" permanently?`)) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/scenarios/${scenario.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.push("/scenarios");
      } else {
        const json = await res.json();
        setError(json.error ?? "Failed to delete scenario.");
      }
    } catch {
      setError("Network error while deleting scenario.");
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return <LoadingState message="Retrieving saved scenario from MongoDB Atlas..." />;
  }

  if (error || !scenario) {
    return (
      <div className="space-y-4">
        <Link
          href="/scenarios"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Saved Scenarios
        </Link>
        <AlertBanner
          variant="error"
          title="Scenario Not Available"
          message={error ?? "Scenario could not be found."}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/scenarios"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-blue-700 mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Saved Scenarios
        </Link>

        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                {scenario.applicationName}
              </h1>
              <Badge variant="blue">{scenario.recommendation.serviceModel}</Badge>
              <Badge variant="navy">{scenario.recommendation.deploymentModel}</Badge>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Saved in MongoDB · {formatDateTime(scenario.createdAt)} ·{" "}
              {scenario.workload.users.toLocaleString("en-IN")} users ·{" "}
              {scenario.workload.storageGb} GB storage · {scenario.workload.transferOutGb}{" "}
              GB transfer/mo
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" /> Link Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> Copy Share Link
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => exportEstimateToPdf(scenario, scenario.id)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" /> PDF Report
            </button>
            <Link
              href={`/compare?a=${scenario.id}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <GitCompareArrows className="h-3.5 w-3.5" /> Compare
            </Link>
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {deleting ? "Deleting..." : "Delete"}
            </button>
          </div>
        </div>
      </div>

      {/* Shareable URL Banner */}
      <Card className="px-4 py-3 bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-slate-600">
          Persistent Shareable ID:{" "}
          <code className="rounded bg-white border border-slate-200 px-1.5 py-0.5 font-semibold text-slate-800">
            /scenario/{scenario.id}
          </code>
        </span>
        <span className="text-emerald-700 font-medium">
          Retrieved directly from MongoDB Atlas
        </span>
      </Card>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-slate-200">
        {(
          [
            { id: "recommendation", label: "Recommendation & Rules" },
            { id: "cost", label: "Cost Analysis & Break-Even" },
            { id: "elasticity", label: "Elasticity Simulation" },
          ] as { id: TabId; label: string }[]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              "px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px",
              tab === item.id
                ? "border-blue-600 text-blue-700"
                : "border-transparent text-slate-600 hover:text-slate-900"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "recommendation" && (
        <RecommendationView estimate={scenario} showNavigation={false} />
      )}
      {tab === "cost" && (
        <CostAnalysisView estimate={scenario} scenarioId={scenario.id} />
      )}
      {tab === "elasticity" && (
        <ElasticityView estimate={scenario} allowEditing={false} />
      )}
    </div>
  );
}
