"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { calculateTax } from "@/lib/tax/engine";
import { formatBDT, formatPercent } from "@/lib/utils/format";
import {
  TAXPAYER_CATEGORY_LABELS,
  type TaxRuleSet,
  type TaxpayerCategory,
} from "@/types/tax";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectNative } from "@/components/ui/select-native";

export function MiniCalculator({ ruleSet }: { ruleSet: TaxRuleSet }) {
  const [annualIncome, setAnnualIncome] = React.useState(1200000);
  const [category, setCategory] = React.useState<TaxpayerCategory>("general");
  const [investment, setInvestment] = React.useState(150000);

  const result = React.useMemo(() => {
    return calculateTax(
      {
        assessmentYear: ruleSet.assessmentYear,
        category,
        residency: "resident",
        location: "dhakaChattogram",
        dependents: 0,
        income: {
          salary: {
            basic: Math.round(annualIncome * 0.6),
            houseRent: Math.round(annualIncome * 0.25),
            medical: Math.round(annualIncome * 0.05),
            conveyance: Math.round(annualIncome * 0.05),
            festivalBonus: Math.round(annualIncome * 0.05),
            otherAllowances: 0,
          },
          business: 0,
          rental: 0,
          interestOther: 0,
          agricultural: 0,
          capitalGains: 0,
        },
        investments: [{ key: "otherApproved", amount: investment }],
        netWealth: 0,
        taxPaid: 0,
      },
      ruleSet
    );
  }, [annualIncome, category, investment, ruleSet]);

  return (
    <div className="surface-card rounded-2xl p-6">
      <div className="flex items-baseline justify-between border-b border-border pb-4">
        <div>
          <p className="text-[14px] font-medium text-foreground">Tax estimate ledger</p>
          <p className="text-[12px] text-muted-foreground mt-0.5">
            Resident salaried taxpayer, Dhaka / Chattogram
          </p>
        </div>
        <span className="font-mono text-[12px] text-muted-foreground">
          AY {ruleSet.assessmentYear}
        </span>
      </div>

      <div className="grid gap-4 py-5 sm:grid-cols-2 border-b border-border">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="mini-income" className="text-[13px] font-normal text-text-secondary">
            Annual gross salary (BDT)
          </Label>
          <Input
            id="mini-income"
            type="number"
            min={0}
            step={10000}
            value={annualIncome}
            onChange={(e) => setAnnualIncome(Math.max(0, Number(e.target.value) || 0))}
            className="font-mono tabular-nums"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="mini-category" className="text-[13px] font-normal text-text-secondary">
            Category
          </Label>
          <SelectNative
            id="mini-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as TaxpayerCategory)}
          >
            {Object.entries(TAXPAYER_CATEGORY_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </SelectNative>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="mini-invest" className="text-[13px] font-normal text-text-secondary">
            Eligible investment (BDT)
          </Label>
          <Input
            id="mini-invest"
            type="number"
            min={0}
            step={10000}
            value={investment}
            onChange={(e) => setInvestment(Math.max(0, Number(e.target.value) || 0))}
            className="font-mono tabular-nums"
          />
        </div>
      </div>

      <dl className="divide-y divide-border text-[14px]">
        <div className="flex items-center justify-between py-2.5">
          <dt className="text-text-secondary">Taxable income after exemption</dt>
          <dd className="font-mono tabular-nums text-foreground">
            {formatBDT(result.totalIncome)}
          </dd>
        </div>
        <div className="flex items-center justify-between py-2.5">
          <dt className="text-text-secondary">Tax-free threshold</dt>
          <dd className="font-mono tabular-nums text-muted-foreground">
            {formatBDT(result.threshold)}
          </dd>
        </div>
        <div className="flex items-center justify-between py-2.5">
          <dt className="text-text-secondary">Gross slab tax</dt>
          <dd className="font-mono tabular-nums text-foreground">
            {formatBDT(result.grossTax)}
          </dd>
        </div>
        <div className="flex items-center justify-between py-2.5">
          <dt className="text-text-secondary">Investment rebate</dt>
          <dd className="font-mono tabular-nums text-positive">
            -{formatBDT(result.rebate.applied)}
          </dd>
        </div>
      </dl>

      <div className="mt-2 flex items-baseline justify-between border-t border-foreground/20 pt-4">
        <div>
          <p className="text-[13px] text-text-secondary">Estimated net tax</p>
          <p className="text-[12px] font-mono text-muted-foreground mt-0.5">
            {formatPercent(result.effectiveRate)} effective
            {result.minimumTaxApplied ? " · minimum tax" : ""}
          </p>
        </div>
        <p className="font-mono text-[28px] font-medium leading-none tracking-[-0.02em] tabular-nums text-primary">
          {formatBDT(result.netTax)}
        </p>
      </div>

      <div className="mt-5 pt-4 border-t border-border flex items-center justify-end">
        <Link
          href="/calculator"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-foreground hover:text-primary transition-colors duration-150"
        >
          Open full calculator
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
        </Link>
      </div>
    </div>
  );
}
