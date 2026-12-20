import Link from "next/link";
import { Suspense } from "react";
import { Plus, ArrowRight } from "lucide-react";
import { requireUser } from "@/lib/auth/server";
import { getUserCalculations } from "@/lib/db/repositories";
import { formatBDT, formatPercent, formatShortDate } from "@/lib/utils/format";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  IncomeCompositionList,
  SlabBreakdownChart,
  YearOverYearChart,
} from "@/components/charts/tax-charts";

async function DashboardOverviewContent() {
  const { user } = await requireUser();
  const calculations = await getUserCalculations(user.id);
  const latest = calculations[0];

  const yearMap = new Map<string, { year: string; income: number; netTax: number }>();
  for (const calc of [...calculations].reverse()) {
    yearMap.set(calc.assessmentYear, {
      year: calc.assessmentYear,
      income: calc.result.totalIncome,
      netTax: calc.result.netTax,
    });
  }
  const yoyData = Array.from(yearMap.values());

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-5">
        <div>
          <p className="font-mono text-[12px] text-muted-foreground mb-1">
            {latest ? `Latest plan · AY ${latest.assessmentYear}` : "Taxpayer ledger"}
          </p>
          <h1 className="text-[28px] font-normal tracking-[-0.02em] leading-tight">
            Overview
          </h1>
        </div>
        <Button variant="accent" asChild>
          <Link href="/dashboard/calculations/new">
            <Plus className="h-4 w-4" strokeWidth={1.5} /> New calculation
          </Link>
        </Button>
      </div>

      {/* Stat row — numbers only, no decorative icons */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <p className="text-[12px] text-muted-foreground">Latest net tax</p>
            <p className="mt-2 font-mono text-[28px] font-medium leading-none tracking-[-0.02em] tabular-nums text-foreground">
              {latest ? formatBDT(latest.result.netTax) : "—"}
            </p>
            <p className="mt-2 text-[12px] text-muted-foreground font-mono">
              {latest ? `AY ${latest.assessmentYear}` : "No saved plans"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <p className="text-[12px] text-muted-foreground">Effective tax rate</p>
            <p className="mt-2 font-mono text-[28px] font-medium leading-none tracking-[-0.02em] tabular-nums text-foreground">
              {latest ? formatPercent(latest.result.effectiveRate) : "—"}
            </p>
            <p className="mt-2 text-[12px] text-muted-foreground font-mono">
              {latest ? `Marginal ${latest.result.marginalRate}%` : "Awaiting data"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <p className="text-[12px] text-muted-foreground">Rebate claimed</p>
            <p className="mt-2 font-mono text-[28px] font-medium leading-none tracking-[-0.02em] tabular-nums text-positive">
              {latest ? formatBDT(latest.result.rebate.applied) : "—"}
            </p>
            <p className="mt-2 text-[12px] text-muted-foreground font-mono">
              {latest
                ? `On ${formatBDT(latest.result.rebate.eligibleInvestment)}`
                : "DPS / Sanchayapatra"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <p className="text-[12px] text-muted-foreground">
              {latest && latest.result.payable < 0 ? "Refundable" : "Payable balance"}
            </p>
            <p className="mt-2 font-mono text-[28px] font-medium leading-none tracking-[-0.02em] tabular-nums text-primary">
              {latest ? formatBDT(Math.abs(latest.result.payable)) : "—"}
            </p>
            <p className="mt-2 text-[12px] text-muted-foreground font-mono">
              {latest ? `TDS ${formatBDT(latest.result.taxPaid)}` : "After TDS"}
            </p>
          </CardContent>
        </Card>
      </div>

      {!latest ? (
        <Card className="py-16 text-center">
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <h2 className="text-[18px] font-medium">No saved calculations</h2>
              <p className="text-[14px] text-muted-foreground max-w-md mx-auto">
                Create your first income tax calculation to view slab charts,
                rebate utilization, and multi-year comparisons.
              </p>
            </div>
            <Button variant="accent" asChild>
              <Link href="/dashboard/calculations/new">Create calculation</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Asymmetric hierarchy: 2/3 wide chart + 1/3 ranked list */}
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-8">
              <CardHeader className="pb-2">
                <CardTitle>Slab breakdown · AY {latest.assessmentYear}</CardTitle>
              </CardHeader>
              <CardContent>
                <SlabBreakdownChart breakdown={latest.result.breakdown} />
              </CardContent>
            </Card>
            <Card className="lg:col-span-4">
              <CardHeader className="pb-4">
                <CardTitle>Income composition</CardTitle>
              </CardHeader>
              <CardContent>
                <IncomeCompositionList heads={latest.result.incomeHeads} />
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle>Income vs net tax trend</CardTitle>
            </CardHeader>
            <CardContent>
              <YearOverYearChart data={yoyData} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-4">
              <CardTitle>Recent calculations</CardTitle>
              <Link
                href="/dashboard/calculations"
                className="inline-flex items-center gap-1 text-[13px] text-text-secondary hover:text-foreground transition-colors duration-150"
              >
                View all <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
              </Link>
            </CardHeader>
            <CardContent className="pt-2">
              <div className="divide-y divide-border">
                {calculations.slice(0, 5).map((calc) => (
                  <Link
                    key={calc._id}
                    href={`/dashboard/calculations/${calc._id}`}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 hover:bg-secondary/40 -mx-2 px-2 rounded-lg transition-colors duration-150"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-[14px]">{calc.title}</span>
                        <Badge variant="outline">AY {calc.assessmentYear}</Badge>
                        <Badge variant={calc.status === "final" ? "default" : "secondary"}>
                          {calc.status}
                        </Badge>
                      </div>
                      <p className="text-[12px] text-muted-foreground font-mono mt-0.5">
                        {formatShortDate(calc.updatedAt)} · Income{" "}
                        {formatBDT(calc.result.totalIncome)}
                      </p>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <p className="text-[14px] font-medium">
                        {formatBDT(calc.result.netTax)}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {formatPercent(calc.result.effectiveRate)} eff.
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[500px] w-full" />}>
      <DashboardOverviewContent />
    </Suspense>
  );
}
