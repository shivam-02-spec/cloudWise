"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Cloud,
  Layers,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Badge, Card } from "@/components/common/UiPrimitives";
import type { EstimateResult } from "@/types";

export function RecommendationView({
  estimate,
  showNavigation = true,
}: {
  estimate: EstimateResult;
  showNavigation?: boolean;
}) {
  const { recommendation, workload } = estimate;

  return (
    <div className="space-y-6">
      {/* Primary Decision Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-6 border-l-4 border-l-blue-600">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex items-center gap-2.5">
              <div className="rounded-lg bg-blue-50 p-2 text-blue-700">
                <Layers className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Recommended Service Model
                </p>
                <h2 className="text-2xl font-bold text-slate-900">
                  {recommendation.serviceModel}
                </h2>
              </div>
            </div>
            <Badge variant="blue">{recommendation.confidence} Confidence</Badge>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            {recommendation.serviceRationale}
          </p>
          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap gap-2 text-xs">
            <Badge variant={workload.osControlRequired ? "navy" : "neutral"}>
              OS Control: {workload.osControlRequired ? "Required" : "Not Required"}
            </Badge>
            <Badge variant="neutral">
              Goal:{" "}
              {workload.applicationType === "consume"
                ? "Consume Existing App"
                : "Deploy Own App"}
            </Badge>
          </div>
        </Card>

        <Card className="p-6 border-l-4 border-l-slate-900">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex items-center gap-2.5">
              <div className="rounded-lg bg-slate-100 p-2 text-slate-800">
                <Cloud className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Recommended Deployment Model
                </p>
                <h2 className="text-2xl font-bold text-slate-900">
                  {recommendation.deploymentModel}
                </h2>
              </div>
            </div>
            <Badge variant="navy">Rule-Based</Badge>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            {recommendation.deploymentRationale}
          </p>
          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap gap-2 text-xs">
            <Badge variant={workload.dataOnCampus ? "amber" : "neutral"}>
              On-Campus Residency: {workload.dataOnCampus ? "Yes" : "No"}
            </Badge>
            <Badge variant="neutral">
              Peak/Avg Ratio: {recommendation.trafficStats.peakToAvgRatio}x
            </Badge>
            <Badge variant="neutral">
              Peak: {recommendation.trafficStats.peakRps} RPS
            </Badge>
          </div>
        </Card>
      </div>

      {/* Triggered Rules Audit Trail */}
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <ShieldCheck className="h-5 w-5 text-emerald-600" />
          <h3 className="text-base font-semibold text-slate-900">
            Exact Rules Triggered
          </h3>
        </div>
        <div className="space-y-3">
          {recommendation.triggeredRules.map((rule) => (
            <div
              key={rule.id}
              className="rounded-lg border border-slate-200 bg-slate-50 p-4 flex flex-col sm:flex-row sm:items-start gap-3"
            >
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="navy">{rule.id}</Badge>
                  <Badge variant="blue">{rule.category}</Badge>
                  <span className="text-sm font-semibold text-slate-900">
                    → {rule.outcome}
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-700">
                  Condition: <code className="rounded bg-white px-1.5 py-0.5 border border-slate-200">{rule.condition}</code>
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {rule.explanation}
                </p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Alternatives Considered */}
      <Card className="p-6">
        <h3 className="text-base font-semibold text-slate-900 mb-3">
          Why Other Service Models Were Not Selected
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recommendation.alternativesConsidered.map((alt) => (
            <div
              key={alt.model}
              className="rounded-lg border border-slate-200 p-4 flex items-start gap-3"
            >
              <XCircle className="h-5 w-5 text-slate-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-slate-800">{alt.model}</p>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  {alt.reasonNotSelected}
                </p>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-slate-500">
          No single cloud service model is universally best — the right choice depends
          on operational control, compliance constraints, and workload traffic patterns.
        </p>
      </Card>

      {showNavigation && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/how-we-decide"
            className="text-sm font-medium text-blue-700 hover:underline"
          >
            Read full decision rules &amp; worked examples →
          </Link>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/cost-analysis"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              View Cost Comparison <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/elasticity"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Open Elasticity Simulator
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
