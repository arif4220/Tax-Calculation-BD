import { Suspense } from "react";
import { requireSuperAdmin } from "@/lib/auth/server";
import { getCollection } from "@/lib/db/mongo";
import { formatBDT, formatPercent } from "@/lib/utils/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

async function AdminCalculationsLoader() {
  await requireSuperAdmin();

  let stats = {
    total: 0,
    avgIncome: 0,
    avgNetTax: 0,
    avgEffectiveRate: 0,
    rebateRate: 0,
  };

  try {
    const col = await getCollection("calculation");
    const docs = await col
      .find(
        {},
        {
          projection: {
            "result.totalIncome": 1,
            "result.netTax": 1,
            "result.effectiveRate": 1,
            "result.rebate.applied": 1,
          },
        }
      )
      .limit(1000)
      .toArray();

    if (docs.length > 0) {
      let inc = 0;
      let tax = 0;
      let rate = 0;
      let rebated = 0;
      for (const d of docs) {
        const r = (d.result || {}) as Record<string, unknown>;
        inc += Number(r.totalIncome || 0);
        tax += Number(r.netTax || 0);
        rate += Number(r.effectiveRate || 0);
        const reb = (r.rebate || {}) as Record<string, unknown>;
        if (Number(reb.applied || 0) > 0) rebated++;
      }
      stats = {
        total: docs.length,
        avgIncome: Math.round(inc / docs.length),
        avgNetTax: Math.round(tax / docs.length),
        avgEffectiveRate: Math.round((rate / docs.length) * 100) / 100,
        rebateRate: Math.round((rebated / docs.length) * 100),
      };
    }
  } catch {
    // fallback zeros
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Anonymized Calculation Insights
        </h1>
        <p className="text-sm text-muted-foreground">
          Aggregate statistics without exposing individual TINs or user identities.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Sampled Calculations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tabular-nums">{stats.total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Avg. Taxable Income
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tabular-nums">
              {formatBDT(stats.avgIncome)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Avg. Net Tax
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tabular-nums">
              {formatBDT(stats.avgNetTax)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Avg. Effective Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tabular-nums">
              {formatPercent(stats.avgEffectiveRate)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.rebateRate}% claimed rebate
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function AdminCalculationsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <AdminCalculationsLoader />
    </Suspense>
  );
}
