"use client";

import React from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatINR } from "@/lib/utils";
import type { BreakEvenAnalysis } from "@/types";

export function BreakEvenChart({ data }: { data: BreakEvenAnalysis }) {
  return (
    <div className="h-[320px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data.series} margin={{ top: 12, right: 20, left: 10, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis
            dataKey="month"
            tick={{ fill: "#475569", fontSize: 12 }}
            tickFormatter={(m: number) => `M${m}`}
            axisLine={{ stroke: "#cbd5e1" }}
          />
          <YAxis
            tick={{ fill: "#475569", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(val: number) =>
              val >= 100000
                ? `₹${(val / 100000).toFixed(1)}L`
                : `₹${Math.round(val / 1000)}k`
            }
          />
          <Tooltip
            formatter={(value: number, name: string) => [formatINR(value), name]}
            labelFormatter={(m) => `Month ${m}`}
            contentStyle={{
              borderRadius: "8px",
              borderColor: "#cbd5e1",
              boxShadow: "0 4px 12px rgba(15, 23, 42, 0.08)",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          {data.breakEvenMonth !== null && (
            <ReferenceLine
              x={data.breakEvenMonth}
              stroke="#059669"
              strokeDasharray="4 4"
              label={{
                value: `Break-even: M${data.breakEvenMonth}`,
                position: "top",
                fill: "#047857",
                fontSize: 11,
                fontWeight: 600,
              }}
            />
          )}
          <Line
            type="monotone"
            dataKey="onPremiseCumulative"
            name="On-Premise (Upfront + Upkeep)"
            stroke="#0f172a"
            strokeWidth={2.5}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="cheapestCloudCumulative"
            name={`Cheapest Cloud (${data.cheapestCloudOptionName})`}
            stroke="#2563eb"
            strokeWidth={2.5}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="paasCumulative"
            name="PaaS"
            stroke="#0284c7"
            strokeWidth={1.5}
            strokeDasharray="4 4"
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="reservedIaasCumulative"
            name="Reserved IaaS"
            stroke="#6366f1"
            strokeWidth={1.5}
            strokeDasharray="2 3"
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
