"use client";

import React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { HourlyElasticityPoint } from "@/types";

export function TrafficCurveChart({
  data,
  height = 260,
}: {
  data: HourlyElasticityPoint[];
  height?: number;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
          <defs>
            <linearGradient id="trafficFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#2563eb" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="hourLabel"
            tick={{ fill: "#475569", fontSize: 11 }}
            interval={2}
            axisLine={{ stroke: "#cbd5e1" }}
          />
          <YAxis
            tick={{ fill: "#475569", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            formatter={(value: number, name: string) => [`${value} RPS`, name]}
            contentStyle={{
              borderRadius: "8px",
              borderColor: "#cbd5e1",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          <Area
            type="monotone"
            dataKey="demandRps"
            name="Incoming Traffic (RPS)"
            stroke="#1d4ed8"
            strokeWidth={2}
            fill="url(#trafficFill)"
          />
          <Line
            type="stepAfter"
            dataKey="actualEffectiveCapacityRps"
            name="Effective Capacity (70% Target)"
            stroke="#0f766e"
            strokeWidth={2}
            strokeDasharray="5 3"
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RequiredInstancesChart({ data }: { data: HourlyElasticityPoint[] }) {
  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="hourLabel"
            tick={{ fill: "#475569", fontSize: 11 }}
            interval={2}
            axisLine={{ stroke: "#cbd5e1" }}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: "#475569", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            formatter={(value: number, name: string) => [`${value} instance(s)`, name]}
            labelFormatter={(label, payload) => {
              const row = payload?.[0]?.payload as HourlyElasticityPoint | undefined;
              if (!row) return label;
              if (row.isHardOverload) return `${label} — HARD OVERLOAD (>100%)`;
              if (row.isSlaBreach) return `${label} — SLA Breach (delay)`;
              return `${label} — Healthy`;
            }}
            contentStyle={{
              borderRadius: "8px",
              borderColor: "#cbd5e1",
              fontSize: "12px",
            }}
          />
          <Bar
            dataKey="requiredInstances"
            name="Required Instances"
            radius={[4, 4, 0, 0]}
          >
            {data.map((entry) => (
              <Cell
                key={entry.hour}
                fill={
                  entry.isHardOverload
                    ? "#dc2626"
                    : entry.isSlaBreach
                      ? "#f59e0b"
                      : "#2563eb"
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function FixedVsDynamicChart({ data }: { data: HourlyElasticityPoint[] }) {
  return (
    <div className="h-[290px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="hourLabel"
            tick={{ fill: "#475569", fontSize: 11 }}
            interval={2}
            axisLine={{ stroke: "#cbd5e1" }}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: "#475569", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            formatter={(value: number, name: string) => [`${value} instance(s)`, name]}
            contentStyle={{
              borderRadius: "8px",
              borderColor: "#cbd5e1",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          <Line
            type="stepAfter"
            dataKey="fixedProvisionedInstances"
            name="Fixed Provisioned (Peak)"
            stroke="#0f172a"
            strokeWidth={2.2}
            strokeDasharray="6 4"
            dot={false}
          />
          <Line
            type="stepAfter"
            dataKey="dynamicProvisionedInstances"
            name="Dynamic Available (1h Delay)"
            stroke="#2563eb"
            strokeWidth={2.5}
            dot={{ r: 2.5 }}
          />
          <Line
            type="stepAfter"
            dataKey="requiredInstances"
            name="Ideal Required Instances"
            stroke="#10b981"
            strokeWidth={1.8}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
