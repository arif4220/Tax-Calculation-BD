import { Suspense } from "react";
import { requireSuperAdmin } from "@/lib/auth/server";
import { getCollection } from "@/lib/db/mongo";
import { getRecentAuditLogs } from "@/lib/db/repositories";
import { formatPercent, formatShortDate } from "@/lib/utils/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CategoryBarChart, SimpleAreaChart } from "@/components/charts/tax-charts";

async function AdminOverviewContent() {
  await requireSuperAdmin();

  let totalUsers = 0;
  let newUsers30d = 0;
  let totalCalculations = 0;
  let avgEffectiveRate = 0;
  let recentUsers: Array<{ id: string; name: string; email: string; role: string; createdAt: string }> = [];
  let incomeBands: Array<{ name: string; value: number }> = [];
  let calcByYear: Array<{ name: string; value: number }> = [];

  try {
    const [usersCol, calcsCol] = await Promise.all([
      getCollection("user"),
      getCollection("calculation"),
    ]);

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const [uCount, uNew, cCount, calcsDocs, usersDocs] = await Promise.all([
      usersCol.countDocuments({ status: { $ne: "deleted" } }),
      usersCol.countDocuments({ createdAt: { $gte: thirtyDaysAgo }, status: { $ne: "deleted" } }),
      calcsCol.countDocuments({}),
      calcsCol
        .find({}, { projection: { assessmentYear: 1, "result.totalIncome": 1, "result.effectiveRate": 1 } })
        .limit(500)
        .toArray(),
      usersCol
        .find({ status: { $ne: "deleted" } })
        .sort({ createdAt: -1 })
        .limit(5)
        .toArray(),
    ]);

    totalUsers = uCount;
    newUsers30d = uNew;
    totalCalculations = cCount;

    if (calcsDocs.length > 0) {
      const rateSum = calcsDocs.reduce(
        (sum, d) => sum + Number((d.result as Record<string, unknown> | undefined)?.effectiveRate || 0),
        0
      );
      avgEffectiveRate = Math.round((rateSum / calcsDocs.length) * 100) / 100;

      const bands = new Map<string, number>([
        ["< 4L", 0],
        ["4L–10L", 0],
        ["10L–20L", 0],
        ["20L–50L", 0],
        ["50L+", 0],
      ]);
      const years = new Map<string, number>();

      for (const d of calcsDocs) {
        const inc = Number((d.result as Record<string, unknown> | undefined)?.totalIncome || 0);
        if (inc < 400_000) bands.set("< 4L", (bands.get("< 4L") || 0) + 1);
        else if (inc < 1_000_000) bands.set("4L–10L", (bands.get("4L–10L") || 0) + 1);
        else if (inc < 2_000_000) bands.set("10L–20L", (bands.get("10L–20L") || 0) + 1);
        else if (inc < 5_000_000) bands.set("20L–50L", (bands.get("20L–50L") || 0) + 1);
        else bands.set("50L+", (bands.get("50L+") || 0) + 1);

        const yr = String(d.assessmentYear || "Unknown");
        years.set(yr, (years.get(yr) || 0) + 1);
      }

      incomeBands = Array.from(bands.entries()).map(([name, value]) => ({ name, value }));
      calcByYear = Array.from(years.entries()).map(([name, value]) => ({ name, value }));
    }

    recentUsers = usersDocs.map((u) => ({
      id: String(u._id),
      name: String(u.name || "—"),
      email: String(u.email || "—"),
      role: String(u.role || "user"),
      createdAt: u.createdAt ? new Date(u.createdAt as string | Date).toISOString() : "",
    }));
  } catch {
    // Graceful empty dashboard if DB unreachable
  }

  const auditLogs = await getRecentAuditLogs(6);

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-5">
        <p className="font-mono text-[12px] text-muted-foreground mb-1">
          Anonymized platform statistics
        </p>
        <h1 className="text-[28px] font-normal tracking-[-0.02em] leading-tight">
          Analytics
        </h1>
      </div>

      {/* Numbers-only stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <p className="text-[12px] text-muted-foreground">Total users</p>
            <p className="mt-2 font-mono text-[28px] font-medium leading-none tabular-nums">
              {totalUsers}
            </p>
            <p className="mt-2 text-[12px] text-muted-foreground">Active accounts</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <p className="text-[12px] text-muted-foreground">New users</p>
            <p className="mt-2 font-mono text-[28px] font-medium leading-none tabular-nums">
              {newUsers30d}
            </p>
            <p className="mt-2 text-[12px] text-muted-foreground">Last 30 days</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <p className="text-[12px] text-muted-foreground">Saved calculations</p>
            <p className="mt-2 font-mono text-[28px] font-medium leading-none tabular-nums">
              {totalCalculations}
            </p>
            <p className="mt-2 text-[12px] text-muted-foreground">All assessment years</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <p className="text-[12px] text-muted-foreground">Average effective rate</p>
            <p className="mt-2 font-mono text-[28px] font-medium leading-none tabular-nums text-primary">
              {formatPercent(avgEffectiveRate)}
            </p>
            <p className="mt-2 text-[12px] text-muted-foreground">Anonymized mean</p>
          </CardContent>
        </Card>
      </div>

      {/* Asymmetric layout: 2/3 main chart + 1/3 recent signups */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader className="pb-2">
            <CardTitle>Income-band distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <CategoryBarChart data={incomeBands} label="Calculations" />
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle>Recent signups</CardTitle>
          </CardHeader>
          <CardContent className="pt-2">
            {recentUsers.length === 0 ? (
              <p className="text-[13px] text-muted-foreground py-8 text-center">
                No users yet
              </p>
            ) : (
              <div className="divide-y divide-border text-[13px]">
                {recentUsers.map((u) => (
                  <div key={u.id} className="flex items-center justify-between py-2.5 gap-2">
                    <div className="min-w-0">
                      <p className="font-medium truncate">{u.name}</p>
                      <p className="text-[12px] text-muted-foreground truncate">{u.email}</p>
                    </div>
                    <Badge variant={u.role === "super_admin" ? "default" : "secondary"}>
                      {u.role}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="pb-2">
            <CardTitle>Calculations by assessment year</CardTitle>
          </CardHeader>
          <CardContent>
            <SimpleAreaChart data={calcByYear} label="Calculations" />
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle>Recent audit log</CardTitle>
          </CardHeader>
          <CardContent className="pt-2">
            {auditLogs.length === 0 ? (
              <p className="text-[13px] text-muted-foreground py-8 text-center">
                No audit events yet
              </p>
            ) : (
              <div className="divide-y divide-border text-[13px]">
                {auditLogs.map((log) => (
                  <div key={log._id} className="flex items-center justify-between py-2.5 gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-[12px] text-foreground truncate">{log.action}</p>
                      <p className="text-[12px] text-muted-foreground truncate">
                        {log.actorEmail || log.actorId}
                      </p>
                    </div>
                    <span className="text-[11px] font-mono text-muted-foreground shrink-0">
                      {formatShortDate(log.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[500px] w-full" />}>
      <AdminOverviewContent />
    </Suspense>
  );
}
