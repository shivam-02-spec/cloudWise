"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatINR } from "@/lib/utils";
import type { MixedCloudPlan } from "@/types";

export function MixedCloudChart({ plan }: { plan: MixedCloudPlan }) {
  const chartData = plan.optionsEvaluated.map((row) => ({
    label: `${row.reservedCount}R`,
    reservedCount: row.reservedCount,
    Reserved: Math.round(row.reservedCost),
    OnDemand: Math.round(row.onDemandCost),
    total: Math.round(row.totalComputeCost),
  }));

  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 10, right: 16, left: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: "#475569", fontSize: 12 }}
            axisLine={{ stroke: "#cbd5e1" }}
          />
          <YAxis
            tick={{ fill: "#475569", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(val: number) =>
              val >= 1000 ? `₹${Math.round(val / 1000)}k` : `₹${val}`
            }
          />
          <Tooltip
            formatter={(value: number, name: string) => [formatINR(value), name]}
            labelFormatter={(_, payload) => {
              const item = payload?.[0]?.payload as
                | { reservedCount: number; total: number }
                | undefined;
              if (!item) return "";
              const isBest = item.reservedCount === plan.reservedInstances;
              return `${item.reservedCount} Reserved + Peak On-Demand${
                isBest ? " ★ Optimal" : ""
              } (Compute: ${formatINR(item.total)})`;
            }}
            contentStyle={{
              borderRadius: "8px",
              borderColor: "#cbd5e1",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          <Bar dataKey="Reserved" stackId="mix" fill="#1e3a8a" name="Reserved Compute" />
          <Bar
            dataKey="OnDemand"
            stackId="mix"
            fill="#60a5fa"
            name="On-Demand Burst"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
