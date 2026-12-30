"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  Database,
  Loader2,
  RotateCcw,
  Save,
  Sparkles,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TRAFFIC_TEMPLATES } from "@/config/cloudConfig";
import { useEstimate } from "@/components/common/EstimateContext";
import { AlertBanner, Badge, Card } from "@/components/common/UiPrimitives";
import { cn, formatHourLabel, formatINR, formatPercent } from "@/lib/utils";
import { validateWorkloadInput } from "@/validators/workloadValidator";
import type { ApplicationType, EstimateResult } from "@/types";

const DEFAULT_CURVE = [...TRAFFIC_TEMPLATES[0]!.curve];

export function WorkloadForm() {
  const { activeEstimate, activeScenarioId, setActiveEstimate } = useEstimate();

  const [applicationName, setApplicationName] = useState(
    activeEstimate?.workload.applicationName ?? ""
  );
  const [users, setUsers] = useState(
    String(activeEstimate?.workload.users ?? 500)
  );
  const [storageGb, setStorageGb] = useState(
    String(activeEstimate?.workload.storageGb ?? 200)
  );
  const [transferOutGb, setTransferOutGb] = useState(
    String(activeEstimate?.workload.transferOutGb ?? 350)
  );
  const [osControlRequired, setOsControlRequired] = useState<boolean>(
    activeEstimate?.workload.osControlRequired ?? false
  );
  const [dataOnCampus, setDataOnCampus] = useState<boolean>(
    activeEstimate?.workload.dataOnCampus ?? false
  );
  const [applicationType, setApplicationType] = useState<ApplicationType>(
    activeEstimate?.workload.applicationType ?? "deploy"
  );
  const [sharedConsortium, setSharedConsortium] = useState<boolean>(
    activeEstimate?.workload.sharedConsortium ?? false
  );
  const [trafficMode, setTrafficMode] = useState<"template" | "custom">("template");
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("college-erp");
  const [trafficCurve, setTrafficCurve] = useState<string[]>(
    (activeEstimate?.workload.trafficCurve ?? DEFAULT_CURVE).map(String)
  );

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<{ id: string; name: string } | null>(
    null
  );
  const [isCalculating, setIsCalculating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [result, setResult] = useState<EstimateResult | null>(activeEstimate);

  const previewChartData = useMemo(
    () =>
      trafficCurve.map((val, hour) => ({
        hour: formatHourLabel(hour),
        rps: Number.isFinite(Number(val)) && Number(val) >= 0 ? Number(val) : 0,
      })),
    [trafficCurve]
  );

  function loadTemplate(templateId: "college-erp" | "food-delivery") {
    const tpl = TRAFFIC_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    setSelectedTemplateId(templateId);
    setTrafficMode("template");
    setTrafficCurve(tpl.curve.map(String));
    setApplicationName((prev) => prev.trim() || `${tpl.name} Workload`);
    setUsers(String(tpl.suggestedDefaults.users));
    setStorageGb(String(tpl.suggestedDefaults.storageGb));
    setTransferOutGb(String(tpl.suggestedDefaults.transferOutGb));
    setOsControlRequired(tpl.suggestedDefaults.osControlRequired);
    setDataOnCampus(tpl.suggestedDefaults.dataOnCampus);
    setApplicationType(tpl.suggestedDefaults.applicationType);
    setFieldErrors({});
    setApiError(null);
  }

  function buildPayload() {
    return {
      applicationName: applicationName.trim(),
      users: users === "" ? NaN : Number(users),
      storageGb: storageGb === "" ? NaN : Number(storageGb),
      transferOutGb: transferOutGb === "" ? NaN : Number(transferOutGb),
      osControlRequired,
      dataOnCampus,
      applicationType,
      sharedConsortium,
      trafficCurve: trafficCurve.map((v) => (v === "" ? NaN : Number(v))),
    };
  }

  async function handleEstimate(e: React.FormEvent) {
    e.preventDefault();
    setApiError(null);
    setSaveSuccess(null);

    const payload = buildPayload();
    const validation = validateWorkloadInput(payload);
    if (!validation.valid || !validation.data) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setIsCalculating(true);

    try {
      const response = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validation.data),
      });
      const json = await response.json();
      if (!response.ok) {
        setApiError(json.error ?? "Estimation failed.");
        if (json.details && typeof json.details === "object") {
          setFieldErrors(json.details);
        }
        return;
      }

      setResult(json);
      setActiveEstimate(json, null);
    } catch {
      setApiError("Network error while calling POST /api/estimate.");
    } finally {
      setIsCalculating(false);
    }
  }

  async function handleSaveScenario() {
    setApiError(null);
    setSaveSuccess(null);

    const payload = buildPayload();
    const validation = validateWorkloadInput(payload);
    if (!validation.valid || !validation.data) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setIsSaving(true);

    try {
      const response = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validation.data),
      });
      const json = await response.json();
      if (!response.ok) {
        setApiError(json.error ?? "Failed to save scenario to MongoDB.");
        if (json.details && typeof json.details === "object") {
          setFieldErrors(json.details);
        }
        return;
      }

      const saved = json.scenario;
      setResult({
        workload: saved.workload,
        recommendation: saved.recommendation,
        costAnalysis: saved.costAnalysis,
        elasticityAnalysis: saved.elasticityAnalysis,
        generatedAt: saved.generatedAt,
      });
      setActiveEstimate(
        {
          workload: saved.workload,
          recommendation: saved.recommendation,
          costAnalysis: saved.costAnalysis,
          elasticityAnalysis: saved.elasticityAnalysis,
          generatedAt: saved.generatedAt,
        },
        saved.id
      );
      setSaveSuccess({ id: saved.id, name: saved.applicationName });
    } catch {
      setApiError("Network error while saving scenario to MongoDB.");
    } finally {
      setIsSaving(false);
    }
  }

  function resetForm() {
    setApplicationName("");
    setUsers("500");
    setStorageGb("200");
    setTransferOutGb("350");
    setOsControlRequired(false);
    setDataOnCampus(false);
    setApplicationType("deploy");
    setSharedConsortium(false);
    setTrafficCurve(DEFAULT_CURVE.map(String));
    setFieldErrors({});
    setApiError(null);
    setSaveSuccess(null);
  }

  function applyBulkCurve(rps: number) {
    setTrafficMode("custom");
    setTrafficCurve(Array.from({ length: 24 }, () => String(rps)));
    setFieldErrors((prev) => {
      const copy = { ...prev };
      delete copy.trafficCurve;
      return copy;
    });
  }

  return (
    <form onSubmit={handleEstimate} className="space-y-6">
      {apiError && <AlertBanner variant="error" title="Request Error" message={apiError} />}

      {saveSuccess && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                Saved &ldquo;{saveSuccess.name}&rdquo; to MongoDB Atlas
              </p>
              <p className="text-xs text-emerald-800">
                Shareable URL:{" "}
                <code className="rounded bg-white px-1.5 py-0.5 border border-emerald-200">
                  /scenario/{saveSuccess.id}
                </code>
              </p>
            </div>
          </div>
          <Link
            href={`/scenario/${saveSuccess.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 shrink-0"
          >
            Open Shareable Page <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Section 1: Application Details */}
      <Card className="p-6">
        <h2 className="text-base font-semibold text-slate-900 mb-4">
          1. Application &amp; Resource Requirements
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="md:col-span-2">
            <label
              htmlFor="applicationName"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Application Name <span className="text-red-500">*</span>
            </label>
            <input
              id="applicationName"
              type="text"
              placeholder="e.g., Campus Placement Portal"
              value={applicationName}
              onChange={(e) => setApplicationName(e.target.value)}
              className={cn(
                "w-full rounded-lg border px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500",
                fieldErrors.applicationName ? "border-red-400" : "border-slate-300"
              )}
            />
            {fieldErrors.applicationName && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.applicationName}</p>
            )}
          </div>

          <div>
            <label htmlFor="users" className="block text-sm font-medium text-slate-700 mb-1">
              Number of Users <span className="text-red-500">*</span>
            </label>
            <input
              id="users"
              type="number"
              min={1}
              step={1}
              value={users}
              onChange={(e) => setUsers(e.target.value)}
              className={cn(
                "w-full rounded-lg border px-3.5 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500",
                fieldErrors.users ? "border-red-400" : "border-slate-300"
              )}
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Used for SaaS per-user pricing (₹150/user/month).
            </p>
            {fieldErrors.users && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.users}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="storageGb"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Storage Requirement (GB) <span className="text-red-500">*</span>
            </label>
            <input
              id="storageGb"
              type="number"
              min={0}
              step="any"
              value={storageGb}
              onChange={(e) => setStorageGb(e.target.value)}
              className={cn(
                "w-full rounded-lg border px-3.5 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500",
                fieldErrors.storageGb ? "border-red-400" : "border-slate-300"
              )}
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Billed at ₹2/GB-month across all five options.
            </p>
            {fieldErrors.storageGb && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.storageGb}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="transferOutGb"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Monthly Data Transfer Out (GB) <span className="text-red-500">*</span>
            </label>
            <input
              id="transferOutGb"
              type="number"
              min={0}
              step="any"
              value={transferOutGb}
              onChange={(e) => setTransferOutGb(e.target.value)}
              className={cn(
                "w-full rounded-lg border px-3.5 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500",
                fieldErrors.transferOutGb ? "border-red-400" : "border-slate-300"
              )}
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Billed at ₹5/GB outbound transfer across all five options.
            </p>
            {fieldErrors.transferOutGb && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.transferOutGb}</p>
            )}
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-700 mb-1">
              Application Goal
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setApplicationType("deploy")}
                className={cn(
                  "rounded-lg border px-3 py-2 text-xs font-medium transition-colors text-left",
                  applicationType === "deploy"
                    ? "border-blue-600 bg-blue-50 text-blue-900"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                )}
              >
                <div className="font-semibold">Deploy own app</div>
                <div className="text-[11px] opacity-80">Custom code / APIs</div>
              </button>
              <button
                type="button"
                onClick={() => setApplicationType("consume")}
                className={cn(
                  "rounded-lg border px-3 py-2 text-xs font-medium transition-colors text-left",
                  applicationType === "consume"
                    ? "border-blue-600 bg-blue-50 text-blue-900"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                )}
              >
                <div className="font-semibold">Consume existing</div>
                <div className="text-[11px] opacity-80">Ready-made SaaS app</div>
              </button>
            </div>
          </div>
        </div>

        {/* Toggle Flags */}
        <div className="mt-5 pt-5 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-3.5 cursor-pointer hover:bg-slate-50">
            <input
              type="checkbox"
              checked={osControlRequired}
              onChange={(e) => setOsControlRequired(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <div>
              <span className="text-sm font-semibold text-slate-900 block">
                OS-Level Control Required
              </span>
              <span className="text-xs text-slate-500">
                Root SSH, custom kernels, drivers, or OS packages (selects IaaS).
              </span>
            </div>
          </label>

          <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-3.5 cursor-pointer hover:bg-slate-50">
            <input
              type="checkbox"
              checked={dataOnCampus}
              onChange={(e) => setDataOnCampus(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <div>
              <span className="text-sm font-semibold text-slate-900 block">
                Data Must Remain on Campus
              </span>
              <span className="text-xs text-slate-500">
                Strict data residency (evaluates Private or Hybrid Cloud).
              </span>
            </div>
          </label>

          <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-3.5 cursor-pointer hover:bg-slate-50">
            <input
              type="checkbox"
              checked={sharedConsortium}
              onChange={(e) => setSharedConsortium(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <div>
              <span className="text-sm font-semibold text-slate-900 block">
                Shared Partner Consortium
              </span>
              <span className="text-xs text-slate-500">
                Shared across institutions with similar compliance (Community Cloud).
              </span>
            </div>
          </label>
        </div>
      </Card>

      {/* Section 2: 24-Hour Traffic Configuration */}
      <Card className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              2. 24-Hour Traffic Curve (Requests per Second)
            </h2>
            <p className="text-xs text-slate-500">
              Choose an illustrative template or enter custom values. Every single hour is
              editable.
            </p>
          </div>
          <div className="flex rounded-lg border border-slate-200 p-0.5 bg-slate-100 text-xs font-medium shrink-0">
            <button
              type="button"
              onClick={() => setTrafficMode("template")}
              className={cn(
                "rounded-md px-3 py-1.5 transition-colors",
                trafficMode === "template"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              Templates
            </button>
            <button
              type="button"
              onClick={() => setTrafficMode("custom")}
              className={cn(
                "rounded-md px-3 py-1.5 transition-colors",
                trafficMode === "custom"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              Custom Curve
            </button>
          </div>
        </div>

        {/* Template Cards */}
        {trafficMode === "template" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
            {TRAFFIC_TEMPLATES.map((tpl) => {
              const selected = selectedTemplateId === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => loadTemplate(tpl.id)}
                  className={cn(
                    "text-left rounded-xl border p-4 transition-all",
                    selected
                      ? "border-blue-600 bg-blue-50/50 ring-1 ring-blue-600"
                      : "border-slate-200 bg-white hover:border-blue-300"
                  )}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      <Sparkles className="h-4 w-4 text-blue-600" />
                      {tpl.name}
                    </span>
                    <Badge variant="amber">{tpl.label}</Badge>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {tpl.description}
                  </p>
                  <p className="mt-2 text-[11px] font-medium text-blue-700">
                    Peak {Math.max(...tpl.curve)} RPS · Click to load (all 24 values remain
                    editable)
                  </p>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">Quick fill all 24 hours:</span>
            {[0, 50, 150, 300, 600].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => applyBulkCurve(val)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 hover:bg-blue-50 hover:border-blue-200"
              >
                {val} RPS
              </button>
            ))}
          </div>
        )}

        {/* Live Mini Traffic Preview Chart */}
        <div className="h-[190px] w-full mb-5 rounded-lg border border-slate-100 bg-slate-50/60 p-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={previewChartData}
              margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="hour"
                tick={{ fill: "#64748b", fontSize: 10 }}
                interval={3}
              />
              <YAxis tick={{ fill: "#64748b", fontSize: 10 }} />
              <Tooltip
                formatter={(v: number) => [`${v} RPS`, "Traffic"]}
                contentStyle={{ borderRadius: "8px", fontSize: "12px" }}
              />
              <Area
                type="monotone"
                dataKey="rps"
                stroke="#2563eb"
                strokeWidth={2}
                fill="#bfdbfe"
                fillOpacity={0.5}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* 24 Editable Hourly Inputs */}
        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12 gap-2">
          {trafficCurve.map((value, hour) => (
            <label key={hour} className="block">
              <span className="block text-[10px] font-medium text-slate-500 mb-0.5">
                {formatHourLabel(hour)}
              </span>
              <input
                type="number"
                min={0}
                step="any"
                aria-label={`Traffic RPS at ${formatHourLabel(hour)}`}
                value={value}
                onChange={(e) => {
                  const next = [...trafficCurve];
                  next[hour] = e.target.value;
                  setTrafficCurve(next);
                }}
                className={cn(
                  "w-full rounded-md border px-2 py-1.5 text-xs tabular-nums focus:outline-none focus:ring-1 focus:ring-blue-500",
                  fieldErrors.trafficCurve ? "border-red-300" : "border-slate-200"
                )}
              />
            </label>
          ))}
        </div>
        {fieldErrors.trafficCurve && (
          <p className="mt-2 text-xs text-red-600">{fieldErrors.trafficCurve}</p>
        )}
      </Card>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={resetForm}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="h-4 w-4" />
          Reset Form
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={isSaving || isCalculating}
            onClick={handleSaveScenario}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-900 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-100 disabled:opacity-50"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {isSaving ? "Saving to MongoDB..." : "Calculate & Save to MongoDB"}
          </button>

          <button
            type="submit"
            disabled={isCalculating || isSaving}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 shadow-xs"
          >
            {isCalculating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Calculator className="h-4 w-4" />
            )}
            {isCalculating ? "Analysing..." : "Run CloudWise Analysis"}
          </button>
        </div>
      </div>

      {/* Inline Result Summary */}
      {result && (
        <Card className="p-6 border-2 border-blue-200 bg-blue-50/30">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-slate-900">
                  Analysis Ready: {result.workload.applicationName}
                </h3>
                {activeScenarioId && (
                  <Badge variant="green">
                    <Database className="h-3 w-3" /> Saved
                  </Badge>
                )}
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Computed server-side via <code>POST /api/estimate</code>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/recommendations"
                className="rounded-lg bg-white border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                Recommendations →
              </Link>
              <Link
                href="/cost-analysis"
                className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Cost Analysis →
              </Link>
              <Link
                href="/elasticity"
                className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Elasticity Sim →
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-lg bg-white border border-slate-200 p-3.5">
              <p className="text-[11px] uppercase font-medium text-slate-500">
                Service / Deployment
              </p>
              <p className="mt-1 text-base font-bold text-slate-900">
                {result.recommendation.serviceModel} ·{" "}
                {result.recommendation.deploymentModel}
              </p>
            </div>
            <div className="rounded-lg bg-white border border-slate-200 p-3.5">
              <p className="text-[11px] uppercase font-medium text-slate-500">
                Cheapest Feasible
              </p>
              <p className="mt-1 text-base font-bold text-emerald-700 tabular-nums">
                {result.costAnalysis.cheapestFeasibleOptionName ?? "None"} (
                {result.costAnalysis.cheapestFeasibleCost !== null
                  ? formatINR(result.costAnalysis.cheapestFeasibleCost)
                  : "N/A"}
                )
              </p>
            </div>
            <div className="rounded-lg bg-white border border-slate-200 p-3.5">
              <p className="text-[11px] uppercase font-medium text-slate-500">
                Elasticity Savings
              </p>
              <p className="mt-1 text-base font-bold text-blue-700 tabular-nums">
                {formatINR(result.elasticityAnalysis.monthlySavings)}/mo (
                {formatPercent(result.elasticityAnalysis.savingsPercent)})
              </p>
            </div>
            <div className="rounded-lg bg-white border border-slate-200 p-3.5">
              <p className="text-[11px] uppercase font-medium text-slate-500">
                SLA Breach Hours
              </p>
              <p
                className={cn(
                  "mt-1 text-base font-bold",
                  result.elasticityAnalysis.slaBreachCount > 0
                    ? "text-amber-600"
                    : "text-emerald-700"
                )}
              >
                {result.elasticityAnalysis.slaBreachCount} hr(s) due to 1h delay
              </p>
            </div>
          </div>
        </Card>
      )}
    </form>
  );
}
