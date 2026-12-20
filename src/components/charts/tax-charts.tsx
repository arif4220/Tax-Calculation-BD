"use client";

import * as React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
  AreaChart,
  Area,
  Legend,
} from "recharts";
import { formatBDT } from "@/lib/utils/format";
import type { IncomeHeadSummary, SlabBreakdownItem } from "@/types/tax";

function BdtTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="surface-card rounded-lg p-3 text-[12px]">
      {label && <p className="mb-1.5 font-mono text-foreground">{label}</p>}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color || "var(--chart-accent)" }}
              />
              {entry.name}
            </span>
            <span className="font-mono tabular-nums text-foreground">
              {formatBDT(Number(entry.value || 0))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Primary chart: single accent on tax owed, neutral muted bar on income slice.
 */
export function SlabBreakdownChart({
  breakdown,
}: {
  breakdown: SlabBreakdownItem[];
}) {
  const data = breakdown.map((b) => ({
    name: `${b.rate}%`,
    amount: b.amount,
    tax: b.tax,
  }));

  if (data.length === 0) {
    return (
      <div className="flex h-72 items-center justify-center text-[13px] text-muted-foreground">
        Enter income to view slab breakdown
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 4, bottom: 4 }} barGap={4}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="name"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 12, fontFamily: "var(--font-mono)" }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11, fontFamily: "var(--font-mono)" }}
            tickFormatter={(v) => `৳${Math.round(v / 1000)}k`}
          />
          <Tooltip content={<BdtTooltip />} cursor={{ fill: "var(--secondary)", opacity: 0.5 }} />
          <Legend wrapperStyle={{ fontSize: 12, color: "var(--muted-foreground)" }} />
          <Bar
            dataKey="amount"
            name="Income in slab"
            fill="var(--chart-muted-2)"
            radius={[4, 4, 0, 0]}
          />
          <Bar
            dataKey="tax"
            name="Tax in slab"
            fill="var(--chart-accent)"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/**
 * Replaces equal-sized rainbow donut with a quiet ranked list + thin horizontal bars.
 */
export function IncomeCompositionList({
  heads,
}: {
  heads: IncomeHeadSummary[];
}) {
  const active = heads
    .filter((h) => h.gross > 0)
    .sort((a, b) => b.gross - a.gross);
  const total = active.reduce((sum, h) => sum + h.gross, 0);

  if (active.length === 0) {
    return (
      <div className="py-12 text-center text-[13px] text-muted-foreground">
        No income entered yet
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {active.map((h, idx) => {
        const pct = total > 0 ? Math.round((h.gross / total) * 100) : 0;
        return (
          <div key={h.key} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2 text-[13px]">
              <span className="text-foreground truncate">{h.label}</span>
              <span className="font-mono tabular-nums text-foreground shrink-0">
                {formatBDT(h.gross)}{" "}
                <span className="text-muted-foreground">({pct}%)</span>
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
              <div
                className="h-full rounded-full transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] origin-left"
                style={{
                  width: `${pct}%`,
                  backgroundColor:
                    idx === 0 ? "var(--chart-accent)" : "var(--chart-muted-1)",
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function YearOverYearChart({
  data,
}: {
  data: Array<{ year: string; income: number; netTax: number }>;
}) {
  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-[13px] text-muted-foreground">
        Save calculations across years to see the trend
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="year"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 12, fontFamily: "var(--font-mono)" }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11, fontFamily: "var(--font-mono)" }}
            tickFormatter={(v) => `৳${Math.round(v / 1000)}k`}
          />
          <Tooltip content={<BdtTooltip />} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Line
            type="monotone"
            dataKey="income"
            name="Total income"
            stroke="var(--chart-muted-1)"
            strokeWidth={2}
            dot={{ r: 3, fill: "var(--chart-muted-1)" }}
          />
          <Line
            type="monotone"
            dataKey="netTax"
            name="Net tax"
            stroke="var(--chart-accent)"
            strokeWidth={2}
            dot={{ r: 3, fill: "var(--chart-accent)" }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ComparisonBarChart({
  data,
}: {
  data: Array<{ name: string; totalIncome: number; grossTax: number; netTax: number }>;
}) {
  if (data.length === 0) {
    return (
      <div className="flex h-72 items-center justify-center text-[13px] text-muted-foreground">
        Select calculations to compare
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 4 }} barGap={4}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="name"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11, fontFamily: "var(--font-mono)" }}
            tickFormatter={(v) => `৳${Math.round(v / 1000)}k`}
          />
          <Tooltip content={<BdtTooltip />} cursor={{ fill: "var(--secondary)", opacity: 0.5 }} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="totalIncome" name="Total income" fill="var(--chart-muted-2)" radius={[4, 4, 0, 0]} />
          <Bar dataKey="grossTax" name="Gross tax" fill="var(--chart-muted-1)" radius={[4, 4, 0, 0]} />
          <Bar dataKey="netTax" name="Net tax" fill="var(--chart-accent)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SimpleAreaChart({
  data,
  dataKey,
  label,
}: {
  data: Array<{ name: string; value: number }>;
  dataKey?: string;
  label: string;
}) {
  if (data.length === 0) {
    return (
      <div className="flex h-60 items-center justify-center text-[13px] text-muted-foreground">
        No data in selected range
      </div>
    );
  }

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="name"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11, fontFamily: "var(--font-mono)" }}
          />
          <YAxis
            allowDecimals={false}
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11, fontFamily: "var(--font-mono)" }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--card)",
              borderColor: "var(--border)",
              borderRadius: 8,
              fontSize: 12,
            }}
          />
          <Area
            type="monotone"
            dataKey={dataKey || "value"}
            name={label}
            stroke="var(--chart-accent)"
            fill="var(--chart-accent)"
            fillOpacity={0.12}
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryBarChart({
  data,
  label,
}: {
  data: Array<{ name: string; value: number }>;
  label: string;
}) {
  if (data.length === 0) {
    return (
      <div className="flex h-60 items-center justify-center text-[13px] text-muted-foreground">
        No records available yet
      </div>
    );
  }

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="name"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11, fontFamily: "var(--font-mono)" }}
          />
          <YAxis
            allowDecimals={false}
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11, fontFamily: "var(--font-mono)" }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--card)",
              borderColor: "var(--border)",
              borderRadius: 8,
              fontSize: 12,
            }}
          />
          <Bar dataKey="value" name={label} fill="var(--chart-accent)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
