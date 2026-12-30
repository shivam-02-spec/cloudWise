"use client";

import React from "react";
import {
  AlertTriangle,
  Award,
  Download,
  IndianRupee,
  Info,
  Layers,
  TrendingDown,
} from "lucide-react";
import { BreakEvenChart } from "@/components/charts/BreakEvenChart";
import { CostBarChart } from "@/components/charts/CostBarChart";
import { MixedCloudChart } from "@/components/charts/MixedCloudChart";
import { AlertBanner, Badge, Card, StatCard } from "@/components/common/UiPrimitives";
import { exportEstimateToPdf } from "@/lib/pdfExport";
import { cn, formatINR, formatPercent } from "@/lib/utils";
import type { EstimateResult } from "@/types";

export function CostAnalysisView({
  estimate,
  scenarioId,
}: {
  estimate: EstimateResult;
  scenarioId?: string | null;
}) {
  const { costAnalysis } = estimate;
  const { mixedCloudPlan, breakEvenAnalysis } = costAnalysis;

  return (
    <div className="space-y-6">
      {/* Top KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Cheapest Feasible Option"
          value={costAnalysis.cheapestFeasibleOptionName ?? "None"}
          subtext={
            costAnalysis.cheapestFeasibleCost !== null
              ? `${formatINR(costAnalysis.cheapestFeasibleCost)} / month`
              : "Check feasibility notes"
          }
          tone="green"
          icon={<Award className="h-5 w-5" />}
        />
        <StatCard
          label="Potential Monthly Savings"
          value={formatINR(costAnalysis.monthlySavingsVsHighest)}
          subtext={`${formatPercent(costAnalysis.savingsPercentVsHighest)} vs highest feasible option`}
          tone="blue"
          icon={<TrendingDown className="h-5 w-5" />}
        />
        <StatCard
          label="Selected IaaS VM Tier"
          value={costAnalysis.selectedVm.name.replace("IaaS ", "")}
          subtext={`${costAnalysis.selectedVm.vcpu} vCPU · ${costAnalysis.selectedVm.ramGb} GB · up to ${costAnalysis.selectedVm.peakInstances} active`}
          tone="default"
          icon={<Layers className="h-5 w-5" />}
        />
        <StatCard
          label="Shared Add-On Costs"
          value={formatINR(costAnalysis.storageCost + costAnalysis.transferCost)}
          subtext={`Storage ${formatINR(costAnalysis.storageCost)} + Transfer ${formatINR(costAnalysis.transferCost)}`}
          tone="amber"
          icon={<IndianRupee className="h-5 w-5" />}
        />
      </div>

      {/* Download PDF Action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          All calculations use the ABES Cloud Rate Card from{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5">
            src/config/cloudConfig.ts
          </code>
          .
        </p>
        <button
          type="button"
          onClick={() => exportEstimateToPdf(estimate, scenarioId ?? undefined)}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
        >
          <Download className="h-4 w-4" />
          Download PDF Report
        </button>
      </div>

      {/* 5 Cost Comparison Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
        {costAnalysis.options.map((opt) => {
          const isBest = opt.id === costAnalysis.cheapestFeasibleOptionId;
          return (
            <Card
              key={opt.id}
              className={cn(
                "p-4 flex flex-col justify-between transition-shadow",
                isBest && "ring-2 ring-emerald-500 border-emerald-500 bg-emerald-50/20",
                !opt.feasible && "border-red-200 bg-red-50/20 opacity-90"
              )}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="text-sm font-bold text-slate-900 leading-tight">
                    {opt.name}
                  </h3>
                  {isBest && <Badge variant="green">Best</Badge>}
                  {!opt.feasible && <Badge variant="red">Infeasible</Badge>}
                </div>

                <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">
                  {formatINR(opt.totalMonthlyCost)}
                  <span className="text-xs font-normal text-slate-500"> /mo</span>
                </p>

                <div className="mt-3 space-y-1 text-xs text-slate-600 border-t border-slate-100 pt-2.5">
                  <div className="flex justify-between">
                    <span>Compute</span>
                    <span className="font-medium tabular-nums">
                      {formatINR(opt.computeCost)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Storage</span>
                    <span className="tabular-nums">{formatINR(opt.storageCost)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Transfer</span>
                    <span className="tabular-nums">{formatINR(opt.transferCost)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-500">
                <p className="font-medium text-slate-700">{opt.details.instanceLabel}</p>
                {opt.infeasibleReason && (
                  <p className="mt-1 text-red-700 font-medium">{opt.infeasibleReason}</p>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Stacked Bar Chart */}
      <Card className="p-6">
        <h3 className="text-base font-semibold text-slate-900 mb-1">
          Monthly Cost Comparison (Compute vs Storage vs Transfer)
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          All five options include identical storage and outbound data transfer charges for
          consistent comparison.
        </p>
        <CostBarChart options={costAnalysis.options} />
      </Card>

      {/* Detailed Cost Breakdown Table */}
      <Card className="overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">
            Detailed Cost Breakdown Table
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3 font-semibold">Option</th>
                <th className="px-4 py-3 font-semibold">Formula Basis</th>
                <th className="px-4 py-3 font-semibold text-right">Compute</th>
                <th className="px-4 py-3 font-semibold text-right">Storage</th>
                <th className="px-4 py-3 font-semibold text-right">Transfer</th>
                <th className="px-4 py-3 font-semibold text-right">Total / Month</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {costAnalysis.options.map((opt) => {
                const isBest = opt.id === costAnalysis.cheapestFeasibleOptionId;
                return (
                  <tr
                    key={opt.id}
                    className={cn(isBest ? "bg-emerald-50/40" : "hover:bg-slate-50")}
                  >
                    <td className="px-5 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                      {opt.name}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 max-w-xs">
                      {opt.details.pricingSummary}
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums">
                      {formatINR(opt.computeCost, true)}
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums">
                      {formatINR(opt.storageCost)}
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums">
                      {formatINR(opt.transferCost)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-bold tabular-nums text-slate-900">
                      {formatINR(opt.totalMonthlyCost, true)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {!opt.feasible ? (
                        <Badge variant="red">Infeasible</Badge>
                      ) : isBest ? (
                        <Badge variant="green">Cheapest</Badge>
                      ) : (
                        <Badge variant="neutral">Feasible</Badge>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* VM Selection Explanation */}
      <Card className="p-6">
        <h3 className="text-base font-semibold text-slate-900 mb-1">
          IaaS VM Tier Selection Analysis
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          All three VM sizes are evaluated across your 24-hour curve at 70% target
          utilisation. The lowest-cost feasible tier is selected automatically.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5">VM Tier</th>
                <th className="px-4 py-2.5">Specs</th>
                <th className="px-4 py-2.5 text-right">Raw / 70% Cap</th>
                <th className="px-4 py-2.5 text-right">Peak Inst.</th>
                <th className="px-4 py-2.5 text-right">Monthly Inst-Hrs</th>
                <th className="px-4 py-2.5 text-right">On-Demand Compute</th>
                <th className="px-4 py-2.5 text-right">Reserved Compute</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {costAnalysis.vmComparison.map((vm) => (
                <tr
                  key={vm.id}
                  className={cn(vm.selected && "bg-blue-50/50 font-medium")}
                >
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="font-semibold text-slate-900">{vm.name}</span>{" "}
                    {vm.selected && <Badge variant="blue">Selected</Badge>}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {vm.vcpu} vCPU · {vm.ramGb} GB · ₹{vm.hourlyRate}/hr
                  </td>
                  <td className="px-4 py-3 text-right text-xs tabular-nums">
                    {vm.capacityRps} / {vm.effectiveCapacityRps} RPS
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {vm.peakInstances}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {vm.monthlyInstanceHours.toLocaleString("en-IN")}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatINR(vm.monthlyComputeCost)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatINR(vm.reservedMonthlyComputeCost)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* BONUS A & BONUS B */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* BONUS B: Mixed Cloud Plan */}
        <Card className="p-6">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h3 className="text-base font-semibold text-slate-900">
              Mixed Cloud Plan (Reserved + On-Demand)
            </h3>
            <Badge variant="blue">Bonus</Badge>
          </div>
          <p className="text-xs text-slate-600 mb-4 leading-relaxed">
            {mixedCloudPlan.explanation}
          </p>
          <div className="grid grid-cols-3 gap-3 mb-4 text-center">
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
              <p className="text-[11px] text-slate-500">Reserved Base</p>
              <p className="text-lg font-bold text-slate-900">
                {mixedCloudPlan.reservedInstances}
              </p>
            </div>
            <div className="rounded-lg bg-blue-50 border border-blue-200 p-2.5">
              <p className="text-[11px] text-blue-700">Peak On-Demand</p>
              <p className="text-lg font-bold text-blue-900">
                {mixedCloudPlan.peakOnDemandInstances}
              </p>
            </div>
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2.5">
              <p className="text-[11px] text-emerald-700">Optimal Total</p>
              <p className="text-base font-bold text-emerald-900 tabular-nums">
                {formatINR(mixedCloudPlan.totalMonthlyCost)}
              </p>
            </div>
          </div>
          <MixedCloudChart plan={mixedCloudPlan} />
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-600">
            <span>
              vs Pure On-Demand:{" "}
              <strong className="text-emerald-700">
                saves {formatINR(mixedCloudPlan.savingsVsOnDemand)}/mo
              </strong>
            </span>
            <span>
              vs Pure Reserved:{" "}
              <strong className="text-emerald-700">
                saves {formatINR(mixedCloudPlan.savingsVsReserved)}/mo
              </strong>
            </span>
          </div>
        </Card>

        {/* BONUS A: Break-Even Analysis */}
        <Card className="p-6">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h3 className="text-base font-semibold text-slate-900">
              {breakEvenAnalysis.horizonMonths}-Month Break-Even Analysis
            </h3>
            <Badge variant="blue">Bonus</Badge>
          </div>
          <p className="text-xs text-slate-600 mb-4 leading-relaxed">
            {breakEvenAnalysis.summary}
          </p>
          <div className="grid grid-cols-3 gap-3 mb-4 text-center">
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
              <p className="text-[11px] text-slate-500">On-Prem CapEx</p>
              <p className="text-base font-bold text-slate-900 tabular-nums">
                {formatINR(breakEvenAnalysis.onPremiseOneTimeCapex)}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
              <p className="text-[11px] text-slate-500">On-Prem / mo</p>
              <p className="text-base font-bold text-slate-900 tabular-nums">
                {formatINR(breakEvenAnalysis.onPremiseMonthlyRecurring)}
              </p>
            </div>
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2.5">
              <p className="text-[11px] text-emerald-700">Break-Even</p>
              <p className="text-base font-bold text-emerald-900">
                {breakEvenAnalysis.breakEvenMonth !== null
                  ? `Month ${breakEvenAnalysis.breakEvenMonth}`
                  : "Never (≤36m)"}
              </p>
            </div>
          </div>
          <BreakEvenChart data={breakEvenAnalysis} />
        </Card>
      </div>

      {/* Assumptions & Warnings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {costAnalysis.options.some((o) => o.warnings.length > 0) && (
          <AlertBanner
            variant="warning"
            title="Capacity & Compliance Notes"
            message={Array.from(
              new Set(costAnalysis.options.flatMap((o) => o.warnings))
            ).join(" • ")}
          />
        )}
        <AlertBanner
          variant="info"
          title="Key Cost Assumptions"
          message="Billing assumes 30 days (720 hours). On-Premise uses 36-month straight-line amortisation (₹2,40,000 ÷ 36 = ₹6,666.67/server/month) plus ₹3,000/month upkeep. Shared storage (₹2/GB) and transfer out (₹5/GB) apply consistently to all five options."
        />
      </div>

      {!costAnalysis.options.every((o) => o.feasible) && (
        <div className="rounded-xl border border-red-200 bg-red-50/70 p-4 flex items-start gap-3 text-xs text-red-900">
          <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">Some options are marked Infeasible</p>
            <ul className="list-disc pl-4 space-y-0.5">
              {costAnalysis.options
                .filter((o) => !o.feasible)
                .map((o) => (
                  <li key={o.id}>
                    <strong>{o.name}:</strong> {o.infeasibleReason}
                  </li>
                ))}
            </ul>
          </div>
        </div>
      )}

      <div className="text-xs text-slate-500 flex items-center gap-1.5">
        <Info className="h-3.5 w-3.5" />
        Break-even uses actual cash outflow (full server CapEx at Month 0 + monthly
        upkeep/storage/transfer), whereas the 5-option table uses amortised monthly cost.
      </div>
    </div>
  );
}
