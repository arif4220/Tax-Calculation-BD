import { Suspense } from "react";
import { requireSuperAdmin } from "@/lib/auth/server";
import { getRecentAuditLogs } from "@/lib/db/repositories";
import { formatShortDate } from "@/lib/utils/format";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

async function AuditLogsLoader() {
  await requireSuperAdmin();
  const logs = await getRecentAuditLogs(100);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Audit Logs</h1>
        <p className="text-sm text-muted-foreground">
          Security and administrative action trail.
        </p>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-secondary/50 text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Action</th>
                <th className="px-4 py-3 text-left font-medium">Actor</th>
                <th className="px-4 py-3 text-left font-medium">Entity</th>
                <th className="px-4 py-3 text-right font-medium">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {logs.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-8 text-center text-muted-foreground"
                  >
                    No audit entries recorded yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log._id}>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className="font-mono text-[11px]">
                        {log.action}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {log.actorEmail || log.actorId}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {log.entity}
                      {log.entityId ? ` #${log.entityId.slice(-6)}` : ""}
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-muted-foreground">
                      {formatShortDate(log.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

export default function AdminAuditLogsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <AuditLogsLoader />
    </Suspense>
  );
}
