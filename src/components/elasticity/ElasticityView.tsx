"use client";

import React, { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  RefreshCw,
  Server,
  TrendingDown,
} from "lucide-react";
import {
  FixedVsDynamicChart,
  RequiredInstancesChart,
  TrafficCurveChart,
} from "@/components/charts/ElasticityCharts";
import {
  AlertBanner,
  Badge,
  Card,
  StatCard,
} from "@/components/common/UiPrimitives";
import { cn, formatHourLabel, formatINR, formatPercent } from "@/lib/utils";
import type { ElasticityAnalysisResult, EstimateResult } from "@/types";

export function ElasticityView({
  estimate,
  onTrafficUpdated,
  allowEditing = true,
}: {
  estimate: EstimateResult;
  onTrafficUpdated?: (updated: EstimateResult) => void;
  allowEditing?: boolean;
}) {
  const [curveValues, setCurveValues] = useState<string[]>(
    estimate.workload.trafficCurve.map(String)
  );
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCurveValues(estimate.workload.trafficCurve.map(String));
  }, [estimate.workload.trafficCurve]);

  const el: ElasticityAnalysisResult = estimate.elasticityAnalysis;

  async function recalculateWithEditedCurve() {
    const parsed: number[] = [];
    for (let h = 0; h < 24; h++) {
      const n = Number(curveValues[h]);
      if (!Number.isFinite(n) || n < 0) {
        setError(`Invalid RPS value at ${formatHourLabel(h)}. Enter a non-negative number.`);
        return;
      }
      parsed.push(n);
    }

    setError(null);
    setIsRecalculating(true);
    try {
      const response = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...estimate.workload,
          trafficCurve: parsed,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Failed to recalculate elasticity simulation.");
      } else if (onTrafficUpdated) {
        onTrafficUpdated(data);
      }
    } catch {
      setError("Network error while calling POST /api/estimate.");
    } finally {
      setIsRecalculating(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Fixed Provisioned (Peak)"
          value={`${el.fixedProvisionedInstances} inst`}
          subtext={`${formatINR(el.fixedMonthlyCost)} / month (24×7)`}
          tone="default"
          icon={<Server className="h-5 w-5" />}
        />
        <StatCard
          label="Over-Provisioning Waste"
          value={formatPercent(el.overProvisioningWastePercent)}
          subtext={`${el.totalFixedInstanceHoursDay - el.totalRequiredInstanceHoursDay} idle inst-hrs / day`}
          tone="amber"
          icon={<Activity className="h-5 w-5" />}
        />
        <StatCard
          label="Money Saved (Dynamic)"
          value={formatINR(el.monthlySavings)}
          subtext={`${formatPercent(el.savingsPercent)} vs fixed provisioning`}
          tone={el.monthlySavings >= 0 ? "green" : "red"}
          icon={<TrendingDown className="h-5 w-5" />}
        />
        <StatCard
          label="SLA Breach Hours"
          value={`${el.slaBreachCount} hr(s)`}
          subtext={
            el.hardOverloadCount > 0
              ? `${el.hardOverloadCount} hard overload (>100% cap)`
              : "No hard overload (>100% cap)"
          }
          tone={el.slaBreachCount > 0 ? "red" : "green"}
          icon={
            el.slaBreachCount > 0 ? (
              <AlertTriangle className="h-5 w-5" />
            ) : (
              <CheckCircle2 className="h-5 w-5" />
            )
          }
        />
      </div>

      {/* SLA Breach Alert Timeline */}
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-blue-600" />
            <h3 className="text-base font-semibold text-slate-900">
              24-Hour SLA Breach Timeline ({el.scaleUpDelayHours}-Hour Scale-Up Delay)
            </h3>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-emerald-500" /> Healthy
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-amber-500" /> Target SLA Breach (&gt;70%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-red-600" /> Hard Overload (&gt;100%)
            </span>
          </div>
        </div>

        <div className="grid grid-cols-6 sm:grid-cols-12 lg:grid-cols-24 gap-1.5">
          {el.hourlyData.map((row) => (
            <div
              key={row.hour}
              title={`${row.hourLabel} | Demand: ${row.demandRps} RPS | Avail: ${row.availableInstances} (Cap: ${row.actualEffectiveCapacityRps} eff / ${row.actualRawCapacityRps} raw) | Util: ${row.utilizationPercent}%`}
              className={cn(
                "rounded-md py-2 px-1 text-center text-[10px] font-semibold text-white cursor-default transition-transform hover:scale-105",
                row.isHardOverload
                  ? "bg-red-600"
                  : row.isSlaBreach
                    ? "bg-amber-500"
                    : "bg-emerald-500"
              )}
            >
              <div>{String(row.hour).padStart(2, "0")}</div>
              <div className="opacity-90 font-normal">{row.availableInstances}</div>
            </div>
          ))}
        </div>

        <p className="mt-3 text-xs text-slate-600">
          {el.slaBreachCount === 0
            ? "No SLA breaches detected! Available capacity stays within the 70% target utilisation across all 24 hours."
            : `Target SLA breaches occur at hour(s): ${el.slaBreachHours.map(formatHourLabel).join(", ")}. Because new instances take ${el.scaleUpDelayHours} hour to boot, sudden demand spikes momentarily exceed available capacity.`}
        </p>
      </Card>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="text-base font-semibold text-slate-900 mb-1">
            Traffic Demand vs Effective Capacity (RPS)
          </h3>
          <p className="text-xs text-slate-500 mb-3">
            Green dashed line shows actual available capacity at{" "}
            {el.targetUtilizationPercent}% target utilisation.
          </p>
          <TrafficCurveChart data={el.hourlyData} />
        </Card>

        <Card className="p-6">
          <h3 className="text-base font-semibold text-slate-900 mb-1">
            Required Instances per Hour
          </h3>
          <p className="text-xs text-slate-500 mb-3">
            Formula: <code>{el.formulas.requiredInstances}</code>
          </p>
          <RequiredInstancesChart data={el.hourlyData} />
        </Card>
      </div>

      <Card className="p-6">
        <h3 className="text-base font-semibold text-slate-900 mb-1">
          Fixed Provisioning vs Dynamic Scaling (1-Hour Delay)
        </h3>
        <p className="text-xs text-slate-500 mb-3">
          Comparing constant peak sizing ({el.fixedProvisionedInstances} instances ={" "}
          {formatINR(el.fixedMonthlyCost)}/mo) against reactive autoscaling (
          {formatINR(el.dynamicMonthlyCost)}/mo at ₹{el.hourlyRate}/inst-hr).
        </p>
        <FixedVsDynamicChart data={el.hourlyData} />
      </Card>

      {/* Editable Traffic Panel */}
      {allowEditing && onTrafficUpdated && (
        <Card className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Adjust 24-Hour Traffic &amp; Recalculate
              </h3>
              <p className="text-xs text-slate-500">
                Edit any hourly RPS value below to see immediate impact on SLA breaches,
                over-provisioning waste, and dynamic scaling savings.
              </p>
            </div>
            <button
              type="button"
              disabled={isRecalculating}
              onClick={recalculateWithEditedCurve}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", isRecalculating && "animate-spin")}
              />
              {isRecalculating ? "Recalculating..." : "Recalculate via API"}
            </button>
          </div>

          {error && <AlertBanner variant="error" message={error} className="mb-4" />}

          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12 gap-2">
            {curveValues.map((val, hour) => (
              <label key={hour} className="block">
                <span className="text-[10px] font-medium text-slate-500 block mb-0.5">
                  {formatHourLabel(hour)}
                </span>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={val}
                  onChange={(e) => {
                    const next = [...curveValues];
                    next[hour] = e.target.value;
                    setCurveValues(next);
                  }}
                  className="w-full rounded-md border border-slate-200 px-2 py-1 text-xs tabular-nums focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </label>
            ))}
          </div>
        </Card>
      )}

      {/* Detailed Hourly Table */}
      <Card className="overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">
            Hourly Simulation Breakdown
          </h3>
          <span className="text-xs text-slate-500">
            Draining overhead: {formatPercent(el.dynamicDrainWastePercent)}
          </span>
        </div>
        <div className="overflow-x-auto max-h-[420px]">
          <table className="w-full text-xs text-left">
            <thead className="sticky top-0 bg-slate-50 text-slate-500 uppercase border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5">Hour</th>
                <th className="px-3 py-2.5 text-right">Demand (RPS)</th>
                <th className="px-3 py-2.5 text-right">Required</th>
                <th className="px-3 py-2.5 text-right">Available</th>
                <th className="px-3 py-2.5 text-right">Fixed</th>
                <th className="px-3 py-2.5 text-right">Eff. Cap (70%)</th>
                <th className="px-3 py-2.5 text-right">Util %</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {el.hourlyData.map((row) => (
                <tr
                  key={row.hour}
                  className={cn(
                    row.isHardOverload
                      ? "bg-red-50/70"
                      : row.isSlaBreach
                        ? "bg-amber-50/70"
                        : "hover:bg-slate-50"
                  )}
                >
                  <td className="px-4 py-2 font-medium tabular-nums">
                    {row.hourLabel}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {row.demandRps}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums font-medium">
                    {row.requiredInstances}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums font-semibold text-blue-700">
                    {row.availableInstances}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate-500">
                    {row.fixedProvisionedInstances}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {row.actualEffectiveCapacityRps}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {row.utilizationPercent.toFixed(1)}%
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    {row.isHardOverload ? (
                      <Badge variant="red">Hard Overload</Badge>
                    ) : row.isSlaBreach ? (
                      <Badge variant="amber">SLA Breach</Badge>
                    ) : row.scaleEvent === "scale-down-draining" ? (
                      <Badge variant="blue">Draining</Badge>
                    ) : (
                      <Badge variant="green">Healthy</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
