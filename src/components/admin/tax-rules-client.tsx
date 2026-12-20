"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, AlertTriangle, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  publishTaxRuleSetAction,
  saveTaxRuleSetAction,
} from "@/actions/admin";
import { formatBDT } from "@/lib/utils/format";
import type { TaxRuleSet } from "@/types/tax";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function TaxRulesClient({ rules }: { rules: TaxRuleSet[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = React.useState<string | null>(null);

  async function handlePublish(id: string) {
    setBusyId(id);
    const res = await publishTaxRuleSetAction(id);
    setBusyId(null);
    if (res.ok) {
      toast.success("Rule set published and active");
      router.refresh();
    } else {
      toast.error(res.error || "Could not publish rule set");
    }
  }

  async function handleClone(rule: TaxRuleSet) {
    const nextYear = prompt("New Assessment Year (format YYYY-YY):", "2029-30");
    if (!nextYear || !/^\d{4}-\d{2}$/.test(nextYear)) {
      if (nextYear) toast.error("Use format YYYY-YY (e.g. 2029-30)");
      return;
    }
    const res = await saveTaxRuleSetAction({
      assessmentYear: nextYear,
      status: "draft",
      effectiveFrom: `${nextYear.slice(0, 4)}-07-01`,
      effectiveTo: `${Number(nextYear.slice(0, 4)) + 1}-06-30`,
      thresholds: rule.thresholds,
      dependentAddition: rule.dependentAddition,
      maxDependents: rule.maxDependents,
      nonResidentFlatRate: rule.nonResidentFlatRate,
      slabs: rule.slabs,
      rebate: rule.rebate,
      minimumTax: rule.minimumTax,
      surcharge: rule.surcharge,
      exemptions: rule.exemptions,
      eligibleInvestments: rule.eligibleInvestments,
      sourceNote: `Cloned from AY ${rule.assessmentYear} (v${rule.version}). Verify before publishing.`,
      isVerified: false,
    });
    if (res.ok) {
      toast.success(`Cloned draft rule set for AY ${nextYear}`);
      router.refresh();
    } else {
      toast.error(res.error || "Could not clone rule set");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Tax Rule Sets</h1>
        <p className="text-sm text-muted-foreground">
          Versioned assessment-year tax schedules. Only one published rule set is
          active per year.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {rules.map((rule) => (
          <Card key={rule._id || rule.assessmentYear}>
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-lg">
                    AY {rule.assessmentYear} · v{rule.version}
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-1">
                    {rule.effectiveFrom} → {rule.effectiveTo}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Badge
                    variant={
                      rule.status === "published"
                        ? "default"
                        : rule.status === "draft"
                        ? "warning"
                        : "secondary"
                    }
                  >
                    {rule.status}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-2 rounded-lg bg-secondary/50 p-3 text-xs">
                <div>
                  <span className="text-muted-foreground">General threshold:</span>{" "}
                  <strong className="tabular-nums">
                    {formatBDT(rule.thresholds.general)}
                  </strong>
                </div>
                <div>
                  <span className="text-muted-foreground">Woman / Senior:</span>{" "}
                  <strong className="tabular-nums">
                    {formatBDT(rule.thresholds.woman)}
                  </strong>
                </div>
                <div>
                  <span className="text-muted-foreground">Rebate cap:</span>{" "}
                  <strong className="tabular-nums">
                    {formatBDT(rule.rebate.cap)}
                  </strong>
                </div>
                <div>
                  <span className="text-muted-foreground">Top rate:</span>{" "}
                  <strong className="tabular-nums">
                    {rule.slabs[rule.slabs.length - 1]?.rate}%
                  </strong>
                </div>
              </div>

              <div className="flex items-start gap-2 text-xs text-muted-foreground">
                {rule.isVerified ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                )}
                <p>{rule.sourceNote}</p>
              </div>

              <div className="flex items-center gap-2 pt-1">
                {rule.status !== "published" && rule._id && !rule._id.startsWith("seed-") && (
                  <Button
                    size="sm"
                    disabled={busyId === rule._id}
                    onClick={() => handlePublish(rule._id!)}
                  >
                    Publish
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleClone(rule)}
                >
                  <Plus className="h-3.5 w-3.5" /> Clone to New Year
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
