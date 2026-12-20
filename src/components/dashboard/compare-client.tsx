"use client";

import * as React from "react";
import Link from "next/link";
import { formatBDT, formatPercent } from "@/lib/utils/format";
import type { SavedCalculation } from "@/types/tax";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ComparisonBarChart } from "@/components/charts/tax-charts";

export function CompareClient({
  calculations,
}: {
  calculations: SavedCalculation[];
}) {
  const [selectedIds, setSelectedIds] = React.useState<string[]>(() =>
    calculations.slice(0, 3).map((c) => c._id)
  );

  function toggleId(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(-4)
    );
  }

  const selected = calculations.filter((c) => selectedIds.includes(c._id));
  const chartData = selected.map((c) => ({
    name: `${c.title.slice(0, 14)} (${c.assessmentYear})`,
    totalIncome: c.result.totalIncome,
    grossTax: c.result.grossTax,
    netTax: c.result.netTax,
  }));

  if (calculations.length === 0) {
    return (
      <Card className="py-14 text-center">
        <CardContent className="space-y-3">
          <h2 className="text-lg font-semibold">Nothing to compare yet</h2>
          <p className="text-sm text-muted-foreground">
            Save at least two calculations to compare scenarios or assessment years.
          </p>
          <Button asChild>
            <Link href="/dashboard/calculations/new">Create Calculation</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Compare Scenarios</h1>
        <p className="text-sm text-muted-foreground">
          Select up to 4 saved calculations to compare side by side.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {calculations.map((c) => {
          const active = selectedIds.includes(c._id);
          return (
            <button
              key={c._id}
              type="button"
              onClick={() => toggleId(c._id)}
              className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-card text-muted-foreground hover:bg-secondary"
              }`}
            >
              {c.title} · AY {c.assessmentYear}
            </button>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Income vs. Tax Comparison</CardTitle>
        </CardHeader>
        <CardContent>
          <ComparisonBarChart data={chartData} />
        </CardContent>
      </Card>

      {selected.length > 0 && (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-secondary/50 text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Metric</th>
                  {selected.map((c) => (
                    <th key={c._id} className="px-4 py-3 text-right font-medium">
                      <div>{c.title}</div>
                      <Badge variant="outline" className="mt-1 text-[10px]">
                        AY {c.assessmentYear}
                      </Badge>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border tabular-nums">
                {[
                  ["Gross Total Income", (c: SavedCalculation) => formatBDT(c.result.grossTotalIncome)],
                  ["Exempt Income", (c: SavedCalculation) => formatBDT(c.result.totalExemptIncome)],
                  ["Taxable Total Income", (c: SavedCalculation) => formatBDT(c.result.totalIncome)],
                  ["Tax-Free Threshold", (c: SavedCalculation) => formatBDT(c.result.threshold)],
                  ["Gross Slab Tax", (c: SavedCalculation) => formatBDT(c.result.grossTax)],
                  ["Investment Rebate", (c: SavedCalculation) => formatBDT(c.result.rebate.applied)],
                  ["Net Tax", (c: SavedCalculation) => formatBDT(c.result.netTax)],
                  ["Effective Rate", (c: SavedCalculation) => formatPercent(c.result.effectiveRate)],
                  ["Payable / Refundable", (c: SavedCalculation) => formatBDT(c.result.payable)],
                ].map(([label, getter]) => (
                  <tr key={String(label)}>
                    <td className="px-4 py-3 font-medium text-muted-foreground">
                      {String(label)}
                    </td>
                    {selected.map((c) => (
                      <td key={c._id} className="px-4 py-3 text-right font-medium">
                        {(getter as (x: SavedCalculation) => string)(c)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
