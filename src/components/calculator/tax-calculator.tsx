"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Save, Printer, Download, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { calculateTax } from "@/lib/tax/engine";
import { saveCalculationAction } from "@/actions/calculations";
import { escapeCsvCell, formatBDT, formatPercent } from "@/lib/utils/format";
import {
  TAXPAYER_CATEGORY_LABELS,
  TAX_LOCATION_LABELS,
  type CalculationInput,
  type TaxLocation,
  type TaxRuleSet,
  type TaxpayerCategory,
  type ResidencyStatus,
} from "@/types/tax";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { SelectNative } from "@/components/ui/select-native";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  IncomeCompositionList,
  SlabBreakdownChart,
} from "@/components/charts/tax-charts";

interface TaxCalculatorProps {
  rules: TaxRuleSet[];
  isAuthenticated: boolean;
  initialId?: string;
  initialTitle?: string;
  initialInput?: CalculationInput;
  defaultCategory?: TaxpayerCategory;
  defaultLocation?: TaxLocation;
}

function buildDefaultInput(
  assessmentYear: string,
  category: TaxpayerCategory = "general",
  location: TaxLocation = "dhakaChattogram"
): CalculationInput {
  return {
    assessmentYear,
    category,
    residency: "resident",
    location,
    dependents: 0,
    income: {
      salary: {
        basic: 900000,
        houseRent: 300000,
        medical: 60000,
        conveyance: 30000,
        festivalBonus: 150000,
        otherAllowances: 0,
      },
      business: 0,
      rental: 0,
      interestOther: 0,
      agricultural: 0,
      capitalGains: 0,
    },
    investments: [
      { key: "dps", amount: 120000 },
      { key: "savingsCert", amount: 100000 },
    ],
    netWealth: 0,
    taxPaid: 0,
  };
}

export function TaxCalculator({
  rules,
  isAuthenticated,
  initialId,
  initialTitle,
  initialInput,
  defaultCategory,
  defaultLocation,
}: TaxCalculatorProps) {
  const router = useRouter();
  const [title, setTitle] = React.useState(
    initialTitle || `Tax plan AY ${rules[0]?.assessmentYear || "2026-27"}`
  );
  const [input, setInput] = React.useState<CalculationInput>(
    initialInput ||
      buildDefaultInput(
        rules[0]?.assessmentYear || "2026-27",
        defaultCategory,
        defaultLocation
      )
  );
  const [saving, setSaving] = React.useState(false);

  const activeRule = React.useMemo(() => {
    return rules.find((r) => r.assessmentYear === input.assessmentYear) || rules[0];
  }, [rules, input.assessmentYear]);

  const result = React.useMemo(() => {
    return calculateTax(input, activeRule);
  }, [input, activeRule]);

  function updateSalary(
    field: keyof CalculationInput["income"]["salary"],
    value: string
  ) {
    const num = Math.max(0, Number(value) || 0);
    setInput((prev) => ({
      ...prev,
      income: {
        ...prev.income,
        salary: { ...prev.income.salary, [field]: num },
      },
    }));
  }

  function updateIncomeHead(
    field: "business" | "rental" | "interestOther" | "agricultural" | "capitalGains",
    value: string
  ) {
    const num = Math.max(0, Number(value) || 0);
    setInput((prev) => ({
      ...prev,
      income: { ...prev.income, [field]: num },
    }));
  }

  function getInvestmentAmount(key: string): number {
    return input.investments.find((i) => i.key === key)?.amount ?? 0;
  }

  function updateInvestment(key: string, value: string) {
    const num = Math.max(0, Number(value) || 0);
    setInput((prev) => {
      const rest = prev.investments.filter((i) => i.key !== key);
      return {
        ...prev,
        investments: num > 0 ? [...rest, { key, amount: num }] : rest,
      };
    });
  }

  async function handleSave(status: "draft" | "final") {
    if (!isAuthenticated) {
      toast.info("Log in to save calculations");
      router.push("/login?next=/calculator");
      return;
    }
    setSaving(true);
    const promise = saveCalculationAction({
      id: initialId,
      title: title.trim() || `Calculation AY ${input.assessmentYear}`,
      status,
      input,
    });
    toast.promise(promise, {
      loading: status === "draft" ? "Saving draft" : "Saving calculation",
      success: (res) => {
        if (!res.ok) throw new Error(res.error || "Save failed");
        if (res.data?.id && !initialId) {
          router.push(`/dashboard/calculations/${res.data.id}`);
        }
        return status === "draft" ? "Draft saved" : "Calculation saved";
      },
      error: (err: Error) => err.message || "Could not save calculation",
    });
    try {
      await promise;
    } finally {
      setSaving(false);
    }
  }

  function handleExportCsv() {
    const rows = [
      ["Field", "Value"],
      ["Title", title],
      ["Assessment Year", input.assessmentYear],
      ["Category", TAXPAYER_CATEGORY_LABELS[input.category]],
      ["Residency", input.residency],
      ["Location", TAX_LOCATION_LABELS[input.location]],
      ["Gross Total Income (BDT)", result.grossTotalIncome],
      ["Exempt Income (BDT)", result.totalExemptIncome],
      ["Taxable Total Income (BDT)", result.totalIncome],
      ["Tax-Free Threshold (BDT)", result.threshold],
      ["Gross Tax (BDT)", result.grossTax],
      ["Investment Rebate (BDT)", result.rebate.applied],
      ["Minimum Tax Applied", result.minimumTaxApplied ? "Yes" : "No"],
      ["Surcharge (BDT)", result.surcharge],
      ["Net Tax (BDT)", result.netTax],
      ["Tax Already Paid / TDS (BDT)", result.taxPaid],
      ["Payable / Refundable (BDT)", result.payable],
      ["Effective Tax Rate (%)", result.effectiveRate],
      [],
      ["Slab", "From (BDT)", "To (BDT)", "Amount (BDT)", "Rate (%)", "Tax (BDT)"],
      ...result.breakdown.map((b) => [
        b.label,
        b.from,
        b.to ?? "No limit",
        b.amount,
        b.rate,
        b.tax,
      ]),
    ];

    const csv = rows.map((r) => r.map(escapeCsvCell).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `taxbd-${input.assessmentYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV exported");
  }

  const maxRebatePossible = Math.min(
    result.rebate.byTaxableIncomePct,
    result.rebate.cap
  );
  const rebateUtilPct =
    maxRebatePossible > 0
      ? Math.min(100, Math.round((result.rebate.applied / maxRebatePossible) * 100))
      : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-border pb-5">
        <div>
          <p className="font-mono text-[12px] text-muted-foreground mb-1">
            AY {activeRule.assessmentYear} · rule set v{activeRule.version}
            {!activeRule.isVerified ? " · draft estimate" : ""}
          </p>
          <h1 className="text-[28px] font-normal tracking-[-0.02em] leading-tight">
            Income tax calculator
          </h1>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setInput(buildDefaultInput(activeRule.assessmentYear))}
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} /> Reset
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <Download className="h-3.5 w-3.5" strokeWidth={1.5} /> CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" strokeWidth={1.5} /> Print
          </Button>
          {isAuthenticated ? (
            <>
              <Button
                variant="secondary"
                size="sm"
                disabled={saving}
                onClick={() => handleSave("draft")}
              >
                Save draft
              </Button>
              <Button
                variant="accent"
                size="sm"
                disabled={saving}
                onClick={() => handleSave("final")}
              >
                <Save className="h-3.5 w-3.5" strokeWidth={1.5} /> Save
              </Button>
            </>
          ) : (
            <Button variant="accent" size="sm" asChild>
              <Link href="/login?next=/calculator">Log in to save</Link>
            </Button>
          )}
        </div>
      </div>

      {!activeRule.isVerified && (
        <p className="text-[12px] text-warning border-b border-border pb-4">
          {activeRule.sourceNote}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Form + primary chart */}
        <div className="lg:col-span-7 space-y-6">
          <Card>
            <CardHeader className="border-b border-border pb-4">
              <CardTitle>Taxpayer profile</CardTitle>
            </CardHeader>
            <CardContent className="pt-5 space-y-4">
              {isAuthenticated && (
                <div className="space-y-1.5">
                  <Label htmlFor="calc-title" className="text-[13px] font-normal text-text-secondary">
                    Calculation title
                  </Label>
                  <Input
                    id="calc-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="FY 2026-27 salary and DPS"
                  />
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="calc-year" className="text-[13px] font-normal text-text-secondary">
                    Assessment year
                  </Label>
                  <SelectNative
                    id="calc-year"
                    value={input.assessmentYear}
                    onChange={(e) =>
                      setInput((prev) => ({
                        ...prev,
                        assessmentYear: e.target.value,
                      }))
                    }
                  >
                    {rules.map((r) => (
                      <option key={r.assessmentYear} value={r.assessmentYear}>
                        AY {r.assessmentYear} (v{r.version})
                      </option>
                    ))}
                  </SelectNative>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="calc-category" className="text-[13px] font-normal text-text-secondary">
                    Taxpayer category
                  </Label>
                  <SelectNative
                    id="calc-category"
                    value={input.category}
                    onChange={(e) =>
                      setInput((prev) => ({
                        ...prev,
                        category: e.target.value as TaxpayerCategory,
                      }))
                    }
                  >
                    {Object.entries(TAXPAYER_CATEGORY_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </SelectNative>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="calc-residency" className="text-[13px] font-normal text-text-secondary">
                    Residency status
                  </Label>
                  <SelectNative
                    id="calc-residency"
                    value={input.residency}
                    onChange={(e) =>
                      setInput((prev) => ({
                        ...prev,
                        residency: e.target.value as ResidencyStatus,
                      }))
                    }
                  >
                    <option value="resident">Resident</option>
                    <option value="non_resident">
                      Non-resident ({activeRule.nonResidentFlatRate}% flat)
                    </option>
                  </SelectNative>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="calc-location" className="text-[13px] font-normal text-text-secondary">
                    Location (minimum tax)
                  </Label>
                  <SelectNative
                    id="calc-location"
                    value={input.location}
                    onChange={(e) =>
                      setInput((prev) => ({
                        ...prev,
                        location: e.target.value as TaxLocation,
                      }))
                    }
                  >
                    {Object.entries(TAX_LOCATION_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </SelectNative>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5">
              <Tabs defaultValue="salary">
                <TabsList>
                  <TabsTrigger value="salary">Salary</TabsTrigger>
                  <TabsTrigger value="other">Other income</TabsTrigger>
                  <TabsTrigger value="rebate">Investments and TDS</TabsTrigger>
                </TabsList>

                <TabsContent value="salary" className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    {[
                      { key: "basic", label: "Basic salary" },
                      { key: "houseRent", label: "House rent allowance" },
                      { key: "medical", label: "Medical allowance" },
                      { key: "conveyance", label: "Conveyance allowance" },
                      { key: "festivalBonus", label: "Festival bonus" },
                      { key: "otherAllowances", label: "Other allowances" },
                    ].map((f) => (
                      <div key={f.key} className="space-y-1.5">
                        <Label
                          htmlFor={`sal-${f.key}`}
                          className="text-[13px] font-normal text-text-secondary"
                        >
                          {f.label}
                        </Label>
                        <Input
                          id={`sal-${f.key}`}
                          type="number"
                          min={0}
                          className="font-mono tabular-nums"
                          value={
                            input.income.salary[
                              f.key as keyof CalculationInput["income"]["salary"]
                            ]
                          }
                          onChange={(e) =>
                            updateSalary(
                              f.key as keyof CalculationInput["income"]["salary"],
                              e.target.value
                            )
                          }
                        />
                      </div>
                    ))}
                  </div>
                  <p className="text-[12px] text-muted-foreground">
                    Exemption applied automatically: lower of one-third of gross salary
                    or {formatBDT(activeRule.exemptions.salaryExemptionCap)}.
                  </p>
                </TabsContent>

                <TabsContent value="other" className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    {[
                      { key: "business", label: "Business or profession" },
                      { key: "rental", label: "Rental income (net)" },
                      { key: "interestOther", label: "Interest, dividend, or other" },
                      { key: "agricultural", label: "Agricultural income" },
                      { key: "capitalGains", label: "Capital gains" },
                    ].map((f) => (
                      <div key={f.key} className="space-y-1.5">
                        <Label
                          htmlFor={`inc-${f.key}`}
                          className="text-[13px] font-normal text-text-secondary"
                        >
                          {f.label}
                        </Label>
                        <Input
                          id={`inc-${f.key}`}
                          type="number"
                          min={0}
                          className="font-mono tabular-nums"
                          value={
                            input.income[
                              f.key as
                                | "business"
                                | "rental"
                                | "interestOther"
                                | "agricultural"
                                | "capitalGains"
                            ]
                          }
                          onChange={(e) =>
                            updateIncomeHead(
                              f.key as
                                | "business"
                                | "rental"
                                | "interestOther"
                                | "agricultural"
                                | "capitalGains",
                              e.target.value
                            )
                          }
                        />
                      </div>
                    ))}
                  </div>
                </TabsContent>

                <TabsContent value="rebate" className="space-y-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    {activeRule.eligibleInvestments.map((opt) => (
                      <div key={opt.key} className="space-y-1.5">
                        <Label
                          htmlFor={`inv-${opt.key}`}
                          className="text-[13px] font-normal text-text-secondary"
                        >
                          {opt.label}
                          {opt.limit && (
                            <span className="ml-1 font-mono text-[11px] text-muted-foreground">
                              cap {formatBDT(opt.limit)}
                            </span>
                          )}
                        </Label>
                        <Input
                          id={`inv-${opt.key}`}
                          type="number"
                          min={0}
                          className="font-mono tabular-nums"
                          value={getInvestmentAmount(opt.key)}
                          onChange={(e) => updateInvestment(opt.key, e.target.value)}
                        />
                      </div>
                    ))}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 border-t border-border pt-4">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="calc-tds"
                        className="text-[13px] font-normal text-text-secondary"
                      >
                        Tax already paid / TDS
                      </Label>
                      <Input
                        id="calc-tds"
                        type="number"
                        min={0}
                        className="font-mono tabular-nums"
                        value={input.taxPaid}
                        onChange={(e) =>
                          setInput((prev) => ({
                            ...prev,
                            taxPaid: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="calc-wealth"
                        className="text-[13px] font-normal text-text-secondary"
                      >
                        Declared net wealth (surcharge)
                      </Label>
                      <Input
                        id="calc-wealth"
                        type="number"
                        min={0}
                        className="font-mono tabular-nums"
                        value={input.netWealth}
                        onChange={(e) =>
                          setInput((prev) => ({
                            ...prev,
                            netWealth: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                      />
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle>Tax by slab</CardTitle>
            </CardHeader>
            <CardContent>
              <SlabBreakdownChart breakdown={result.breakdown} />
            </CardContent>
          </Card>
        </div>

        {/* Right: Ledger statement sheet */}
        <div className="lg:col-span-5 space-y-6">
          <div className="surface-card rounded-xl p-6 sticky top-20 space-y-6">
            <div className="border-b border-border pb-5">
              <div className="flex items-baseline justify-between">
                <span className="text-[13px] text-text-secondary">
                  {result.payable < 0 ? "Estimated refund" : "Net tax payable"}
                </span>
                <span className="font-mono text-[12px] text-muted-foreground tabular-nums">
                  {formatPercent(result.effectiveRate)} effective
                </span>
              </div>
              <p className="mt-2 font-mono text-[32px] font-medium leading-none tracking-[-0.02em] tabular-nums text-primary">
                {formatBDT(Math.abs(result.payable))}
              </p>
              <p className="mt-2 text-[12px] font-mono text-muted-foreground tabular-nums">
                Net tax {formatBDT(result.netTax)} · TDS paid {formatBDT(result.taxPaid)}
              </p>
            </div>

            <dl className="divide-y divide-border text-[13px]">
              <div className="flex justify-between py-2">
                <dt className="text-text-secondary">Gross total income</dt>
                <dd className="font-mono tabular-nums">
                  {formatBDT(result.grossTotalIncome)}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-text-secondary">Exempt income</dt>
                <dd className="font-mono tabular-nums text-positive">
                  -{formatBDT(result.totalExemptIncome)}
                </dd>
              </div>
              <div className="flex justify-between py-2 font-medium">
                <dt>Taxable total income</dt>
                <dd className="font-mono tabular-nums">
                  {formatBDT(result.totalIncome)}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-text-secondary">Tax-free threshold</dt>
                <dd className="font-mono tabular-nums text-muted-foreground">
                  {formatBDT(result.threshold)}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-text-secondary">Gross slab tax</dt>
                <dd className="font-mono tabular-nums">
                  {formatBDT(result.grossTax)}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-text-secondary">Investment rebate</dt>
                <dd className="font-mono tabular-nums text-positive">
                  -{formatBDT(result.rebate.applied)}
                </dd>
              </div>
              {result.minimumTaxApplied && (
                <div className="flex justify-between py-2 text-warning">
                  <dt>Minimum tax applied</dt>
                  <dd className="font-mono tabular-nums">
                    {formatBDT(result.minimumTax)}
                  </dd>
                </div>
              )}
              {result.surcharge > 0 && (
                <div className="flex justify-between py-2">
                  <dt className="text-text-secondary">
                    Wealth surcharge ({result.surchargeRate}%)
                  </dt>
                  <dd className="font-mono tabular-nums">
                    +{formatBDT(result.surcharge)}
                  </dd>
                </div>
              )}
            </dl>

            <div className="space-y-2 border-t border-border pt-4">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-text-secondary">Rebate utilization</span>
                <span className="font-mono tabular-nums text-muted-foreground">
                  {rebateUtilPct}% of {formatBDT(maxRebatePossible)}
                </span>
              </div>
              <Progress value={rebateUtilPct} />
            </div>

            <div className="border-t border-border pt-4">
              <h4 className="mb-2 text-[13px] font-medium text-foreground">
                Slab breakdown
              </h4>
              <table className="w-full text-[12px]">
                <thead className="border-b border-border text-muted-foreground">
                  <tr>
                    <th className="py-1.5 text-left font-normal">Slab</th>
                    <th className="py-1.5 text-right font-normal">Amount</th>
                    <th className="py-1.5 text-right font-normal">Tax</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border font-mono tabular-nums">
                  {result.breakdown.map((row, idx) => (
                    <tr key={idx}>
                      <td className="py-2 font-sans text-text-secondary">{row.label}</td>
                      <td className="py-2 text-right text-muted-foreground">
                        {formatBDT(row.amount)}
                      </td>
                      <td className="py-2 text-right text-foreground">
                        {formatBDT(row.tax)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border-t border-border pt-4">
              <h4 className="mb-3 text-[13px] font-medium text-foreground">
                Income composition
              </h4>
              <IncomeCompositionList heads={result.incomeHeads} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
