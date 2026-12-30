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
import type { CostOptionBreakdown } from "@/types";

export function CostBarChart({ options }: { options: CostOptionBreakdown[] }) {
  const data = options.map((opt) => ({
    name: opt.shortName,
    fullName: opt.name,
    Compute: Math.round(opt.computeCost),
    Storage: Math.round(opt.storageCost),
    Transfer: Math.round(opt.transferCost),
    total: Math.round(opt.totalMonthlyCost),
    feasible: opt.feasible,
  }));

  return (
    <div className="h-[320px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 12, right: 16, left: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fill: "#475569", fontSize: 12 }}
            axisLine={{ stroke: "#cbd5e1" }}
            tickLine={false}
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
                | { fullName: string; feasible: boolean; total: number }
                | undefined;
              if (!item) return "";
              return `${item.fullName} — Total: ${formatINR(item.total)}${
                item.feasible ? "" : " (Infeasible)"
              }`;
            }}
            contentStyle={{
              borderRadius: "8px",
              borderColor: "#cbd5e1",
              boxShadow: "0 4px 12px rgba(15, 23, 42, 0.08)",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          <Bar dataKey="Compute" stackId="cost" fill="#1e3a8a" radius={[0, 0, 0, 0]} />
          <Bar dataKey="Storage" stackId="cost" fill="#2563eb" radius={[0, 0, 0, 0]} />
          <Bar dataKey="Transfer" stackId="cost" fill="#60a5fa" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
