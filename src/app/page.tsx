"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BookOpen,
  Cloud,
  Database,
  IndianRupee,
  Layers,
  Server,
  SlidersHorizontal,
} from "lucide-react";
import {
  AlertBanner,
  Badge,
  Card,
  StatCard,
} from "@/components/common/UiPrimitives";
import {
  ADDITIONAL_COSTS,
  HACKATHON_META,
  ON_PREMISE_CONFIG,
  PAAS_CONFIG,
  SAAS_CONFIG,
  SYSTEM_PARAMS,
} from "@/config/cloudConfig";
import { formatDateTime, formatINR } from "@/lib/utils";
import type { SavedScenario } from "@/types";

export default function DashboardPage() {
  const [scenarios, setScenarios] = useState<SavedScenario[]>([]);
  const [totalCount, setTotalCount] = useState<number | null>(null);
  const [dbError, setDbError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/scenarios?limit=5")
      .then(async (res) => {
        const json = await res.json();
        if (!active) return;
        if (!res.ok) {
          setDbError(json.error ?? "Database unavailable.");
          setTotalCount(null);
          setScenarios([]);
        } else {
          setScenarios(json.scenarios ?? []);
          setTotalCount(json.count ?? 0);
          setDbError(null);
        }
      })
      .catch(() => {
        if (active) setDbError("Could not reach /api/scenarios.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-blue-950 to-blue-900 text-white p-6 sm:p-8 shadow-sm">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-blue-200 border border-white/15">
            <Cloud className="h-3.5 w-3.5" />
            {HACKATHON_META.college} · {HACKATHON_META.event}
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Welcome to CloudWise
          </h1>
          <p className="text-sm sm:text-base text-blue-100 leading-relaxed">
            A full-stack cloud service-model and cost advisor for startups. Analyse your
            24-hour workload, get explainable IaaS/PaaS/SaaS recommendations, compare five
            hosting options using the ABES Cloud Rate Card, and simulate elastic scaling
            with 1-hour boot delay.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/workload"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-400 transition-colors shadow-sm"
            >
              Start New Analysis <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/how-we-decide"
              className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20 border border-white/20 transition-colors"
            >
              <BookOpen className="h-4 w-4" />
              How We Decide
            </Link>
          </div>
        </div>
      </div>

      {/* Real Database Metrics (Zero Fake Stats) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Saved Scenarios (MongoDB)"
          value={loading ? "…" : totalCount !== null ? String(totalCount) : "Offline"}
          subtext={
            dbError
              ? "Configure MONGODB_URI to enable persistence"
              : "Live count from MongoDB Atlas"
          }
          tone={dbError ? "amber" : "blue"}
          icon={<Database className="h-5 w-5" />}
        />
        <StatCard
          label="Target Utilisation"
          value={`${SYSTEM_PARAMS.targetUtilization * 100}%`}
          subtext={`Min ${SYSTEM_PARAMS.minInstances} inst · ${SYSTEM_PARAMS.scaleUpDelayHours}h scale-up delay`}
          tone="default"
          icon={<Activity className="h-5 w-5" />}
        />
        <StatCard
          label="Billing Period"
          value={`${SYSTEM_PARAMS.billingHours} hrs`}
          subtext={`${SYSTEM_PARAMS.billingDays} days × ${SYSTEM_PARAMS.trafficHours} hours`}
          tone="default"
          icon={<IndianRupee className="h-5 w-5" />}
        />
        <StatCard
          label="Add-On Rates"
          value={`₹${ADDITIONAL_COSTS.storagePerGbMonth} / ₹${ADDITIONAL_COSTS.transferOutPerGb}`}
          subtext="Storage/GB-mo · Transfer Out/GB"
          tone="green"
          icon={<Server className="h-5 w-5" />}
        />
      </div>

      {/* Quick Module Shortcuts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link href="/cost-analysis" className="group">
          <Card className="p-5 h-full hover:border-blue-400 hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-3">
              <div className="rounded-lg bg-blue-50 p-2.5 text-blue-700">
                <IndianRupee className="h-5 w-5" />
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
            </div>
            <h2 className="font-semibold text-slate-900">Cost Analysis</h2>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Compare On-Demand IaaS, Reserved IaaS, PaaS, SaaS, and On-Premise with
              break-even charts, Mixed Cloud plans, and PDF reports.
            </p>
          </Card>
        </Link>

        <Link href="/elasticity" className="group">
          <Card className="p-5 h-full hover:border-blue-400 hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-3">
              <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-700">
                <Activity className="h-5 w-5" />
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-emerald-600 transition-colors" />
            </div>
            <h2 className="font-semibold text-slate-900">Elasticity Simulator</h2>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Model 24-hour autoscaling with 1-hour scale-up delay. Detect SLA breach
              hours, over-provisioning waste, and scaling savings.
            </p>
          </Card>
        </Link>

        <Link href="/compare" className="group">
          <Card className="p-5 h-full hover:border-blue-400 hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-3">
              <div className="rounded-lg bg-slate-100 p-2.5 text-slate-700">
                <SlidersHorizontal className="h-5 w-5" />
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-slate-900 transition-colors" />
            </div>
            <h2 className="font-semibold text-slate-900">Compare Scenarios</h2>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Select any two MongoDB-saved scenarios to compare service models, costs,
              instances, SLA breaches, and elasticity savings side-by-side.
            </p>
          </Card>
        </Link>
      </div>

      {/* Cloud Service-Model Overview */}
      <Card className="p-6">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-blue-600" />
            <h2 className="text-base font-semibold text-slate-900">
              Cloud Service-Model Overview
            </h2>
          </div>
          <Link
            href="/how-we-decide"
            className="text-xs font-semibold text-blue-700 hover:underline"
          >
            View decision rules →
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-lg border border-slate-200 p-4 bg-slate-50/50">
            <div className="flex items-center justify-between mb-1.5">
              <h3 className="font-bold text-slate-900">IaaS</h3>
              <Badge variant="navy">Full OS Control</Badge>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Rent virtual machines (Small/Medium/Large from ₹4–₹16/hr) with root access.
              Best when you need custom OS configuration, kernel modules, or special
              daemons.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 p-4 bg-blue-50/40">
            <div className="flex items-center justify-between mb-1.5">
              <h3 className="font-bold text-slate-900">PaaS</h3>
              <Badge variant="blue">₹{PAAS_CONFIG.hourlyRatePerInstance}/hr · {PAAS_CONFIG.capacityRps} RPS</Badge>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Deploy your own application code without managing servers or OS patches.
              Scales horizontally one instance at a time for changing traffic.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 p-4 bg-emerald-50/40">
            <div className="flex items-center justify-between mb-1.5">
              <h3 className="font-bold text-slate-900">SaaS</h3>
              <Badge variant="green">₹{SAAS_CONFIG.monthlyRatePerUser}/user/mo</Badge>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Consume a finished, provider-managed application with unlimited capacity.
              Zero infrastructure management; compare against On-Premise ({formatINR(ON_PREMISE_CONFIG.hardwareCostPerServer)} CapEx/server).
            </p>
          </div>
        </div>
      </Card>

      {/* Recent Scenarios from MongoDB */}
      <Card className="p-6">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="text-base font-semibold text-slate-900">
            Recent Saved Scenarios
          </h2>
          <Link
            href="/scenarios"
            className="text-xs font-semibold text-blue-700 hover:underline"
          >
            View all scenarios →
          </Link>
        </div>

        {dbError && (
          <AlertBanner
            variant="warning"
            title="MongoDB Atlas Not Connected"
            message={`${dbError} Stateless workload analysis (/workload, /cost-analysis, /elasticity) still works normally via POST /api/estimate.`}
          />
        )}

        {!dbError && loading && (
          <p className="text-sm text-slate-500 py-4">Loading recent scenarios…</p>
        )}

        {!dbError && !loading && scenarios.length === 0 && (
          <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center">
            <p className="text-sm font-medium text-slate-700">
              No saved scenarios in MongoDB yet.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Run a workload analysis and click &ldquo;Calculate &amp; Save to MongoDB&rdquo;
              to create your first shareable scenario URL.
            </p>
            <Link
              href="/workload"
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Create First Scenario
            </Link>
          </div>
        )}

        {!dbError && !loading && scenarios.length > 0 && (
          <div className="divide-y divide-slate-100">
            {scenarios.map((sc) => (
              <Link
                key={sc.id}
                href={`/scenario/${sc.id}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3.5 hover:bg-slate-50 px-2 rounded-lg transition-colors"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {sc.applicationName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {sc.workload.users.toLocaleString("en-IN")} users · Peak{" "}
                    {sc.recommendation.trafficStats.peakRps} RPS ·{" "}
                    {formatDateTime(sc.createdAt)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="blue">{sc.recommendation.serviceModel}</Badge>
                  <Badge variant="neutral">{sc.recommendation.deploymentModel}</Badge>
                  <span className="text-sm font-bold text-slate-900 tabular-nums">
                    {sc.costAnalysis.cheapestFeasibleCost !== null
                      ? `${formatINR(sc.costAnalysis.cheapestFeasibleCost)}/mo`
                      : "N/A"}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
