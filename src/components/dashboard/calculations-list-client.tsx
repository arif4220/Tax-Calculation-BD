"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, Trash2, Search, Eye, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  deleteCalculationAction,
  duplicateCalculationAction,
} from "@/actions/calculations";
import { formatBDT, formatPercent, formatShortDate } from "@/lib/utils/format";
import type { SavedCalculation } from "@/types/tax";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { SelectNative } from "@/components/ui/select-native";
import { Card, CardContent } from "@/components/ui/card";

export function CalculationsListClient({
  calculations,
}: {
  calculations: SavedCalculation[];
}) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [yearFilter, setYearFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");

  const years = React.useMemo(
    () => Array.from(new Set(calculations.map((c) => c.assessmentYear))),
    [calculations]
  );

  const filtered = React.useMemo(() => {
    return calculations.filter((c) => {
      if (yearFilter !== "all" && c.assessmentYear !== yearFilter) return false;
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (query.trim()) {
        return c.title.toLowerCase().includes(query.trim().toLowerCase());
      }
      return true;
    });
  }, [calculations, query, yearFilter, statusFilter]);

  async function handleDelete(id: string) {
    if (!confirm("Delete this saved calculation?")) return;
    const res = await deleteCalculationAction(id);
    if (res.ok) {
      toast.success("Calculation deleted");
      router.refresh();
    } else {
      toast.error(res.error || "Could not delete");
    }
  }

  async function handleDuplicate(id: string) {
    const res = await duplicateCalculationAction(id);
    if (res.ok) {
      toast.success("Calculation duplicated");
      router.refresh();
    } else {
      toast.error(res.error || "Could not duplicate");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-5">
        <div>
          <p className="font-mono text-[12px] text-muted-foreground mb-1">
            {calculations.length} saved
          </p>
          <h1 className="text-[28px] font-normal tracking-[-0.02em] leading-tight">
            Calculations
          </h1>
        </div>
        <Button variant="accent" asChild>
          <Link href="/dashboard/calculations/new">
            <Plus className="h-4 w-4" strokeWidth={1.5} /> New calculation
          </Link>
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
          <Input
            placeholder="Search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <SelectNative
          value={yearFilter}
          onChange={(e) => setYearFilter(e.target.value)}
        >
          <option value="all">All years</option>
          {years.map((y) => (
            <option key={y} value={y}>
              AY {y}
            </option>
          ))}
        </SelectNative>
        <SelectNative
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All statuses</option>
          <option value="final">Final</option>
          <option value="draft">Draft</option>
        </SelectNative>
      </div>

      {filtered.length === 0 ? (
        <Card className="py-12 text-center">
          <CardContent className="space-y-3">
            <p className="text-[14px] text-muted-foreground">
              No calculations match the current filters
            </p>
            <Button variant="outline" size="sm" asChild>
              <Link href="/dashboard/calculations/new">Create calculation</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-left font-normal">Title</th>
                  <th className="px-4 py-3 text-left font-normal">Year</th>
                  <th className="px-4 py-3 text-left font-normal">Status</th>
                  <th className="px-4 py-3 text-right font-normal">Taxable income</th>
                  <th className="px-4 py-3 text-right font-normal">Net tax</th>
                  <th className="px-4 py-3 text-right font-normal">Effective rate</th>
                  <th className="px-4 py-3 text-right font-normal">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((calc) => (
                  <tr key={calc._id} className="hover:bg-secondary/40 transition-colors duration-150">
                    <td className="px-4 py-3">
                      <Link
                        href={`/dashboard/calculations/${calc._id}`}
                        className="font-medium text-foreground hover:text-primary transition-colors duration-150"
                      >
                        {calc.title}
                      </Link>
                      <p className="text-[11px] font-mono text-muted-foreground mt-0.5">
                        {formatShortDate(calc.updatedAt)} · v{calc.ruleSetVersion}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline">AY {calc.assessmentYear}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={calc.status === "final" ? "default" : "secondary"}>
                        {calc.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {formatBDT(calc.result.totalIncome)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-medium tabular-nums">
                      {formatBDT(calc.result.netTax)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-muted-foreground">
                      {formatPercent(calc.result.effectiveRate)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                          <Link href={`/dashboard/calculations/${calc._id}`} title="Open">
                            <Eye className="h-3.5 w-3.5" strokeWidth={1.5} />
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handleDuplicate(calc._id)}
                          title="Duplicate"
                        >
                          <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => handleDelete(calc._id)}
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </Button>
                      </div>
                    </td>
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
