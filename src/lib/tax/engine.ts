import type {
  CalculationInput,
  CalculationResult,
  IncomeHeadSummary,
  RebateBreakdown,
  SlabBreakdownItem,
  TaxRuleSet,
} from "@/types/tax";

/**
 * Pure integer BDT rounding helper.
 * All currency math operates in integer BDT and rounds only at documented boundaries.
 * Rule: Math.round() half-away-from-zero for non-negative monetary values.
 */
function roundBDT(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value);
}

function clampNonNegativeInt(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.round(value);
}

/**
 * Pure, deterministic Bangladesh Individual Income Tax calculator.
 * Framework-free — accepts validated CalculationInput and a TaxRuleSet document.
 *
 * Rounding rules:
 * 1. All input amounts are rounded to nearest integer BDT (>= 0).
 * 2. Salary exemption = min(round(grossSalary * fraction), cap).
 * 3. Each slab tax = round(amountInSlab * rate / 100).
 * 4. Rebate candidates are each rounded to nearest integer BDT before taking min().
 * 5. Surcharge = round(netTaxAfterMinimum * surchargeRate / 100).
 * 6. Effective tax rate = round((netTax / totalIncome) * 10000) / 100 (2 decimal places).
 */
export function calculateTax(
  input: CalculationInput,
  ruleSet: TaxRuleSet
): CalculationResult {
  // 1. Normalize & compute income per head
  const salaryGross =
    clampNonNegativeInt(input.income.salary.basic) +
    clampNonNegativeInt(input.income.salary.houseRent) +
    clampNonNegativeInt(input.income.salary.medical) +
    clampNonNegativeInt(input.income.salary.conveyance) +
    clampNonNegativeInt(input.income.salary.festivalBonus) +
    clampNonNegativeInt(input.income.salary.otherAllowances);

  const salaryExemptCap = Math.min(
    roundBDT(salaryGross * ruleSet.exemptions.salaryExemptionFraction),
    clampNonNegativeInt(ruleSet.exemptions.salaryExemptionCap)
  );
  const salaryExempt = Math.min(salaryGross, salaryExemptCap);
  const salaryTaxable = salaryGross - salaryExempt;

  const businessGross = clampNonNegativeInt(input.income.business);
  const rentalGross = clampNonNegativeInt(input.income.rental);
  const interestOtherGross = clampNonNegativeInt(input.income.interestOther);
  const agriGross = clampNonNegativeInt(input.income.agricultural);
  const capitalGainsGross = clampNonNegativeInt(input.income.capitalGains);

  const hasNonAgriIncome =
    salaryGross > 0 ||
    businessGross > 0 ||
    rentalGross > 0 ||
    interestOtherGross > 0 ||
    capitalGainsGross > 0;

  const agriExempt =
    !hasNonAgriIncome && agriGross > 0
      ? Math.min(
          agriGross,
          clampNonNegativeInt(ruleSet.exemptions.agriSoleSourceExemption)
        )
      : 0;
  const agriTaxable = agriGross - agriExempt;

  const incomeHeads: IncomeHeadSummary[] = [
    {
      key: "salary",
      label: "Salary",
      gross: salaryGross,
      exempt: salaryExempt,
      taxable: salaryTaxable,
    },
    {
      key: "business",
      label: "Business / Profession",
      gross: businessGross,
      exempt: 0,
      taxable: businessGross,
    },
    {
      key: "rental",
      label: "Rental Income",
      gross: rentalGross,
      exempt: 0,
      taxable: rentalGross,
    },
    {
      key: "interestOther",
      label: "Interest / Dividend / Other",
      gross: interestOtherGross,
      exempt: 0,
      taxable: interestOtherGross,
    },
    {
      key: "agricultural",
      label: "Agricultural Income",
      gross: agriGross,
      exempt: agriExempt,
      taxable: agriTaxable,
    },
    {
      key: "capitalGains",
      label: "Capital Gains",
      gross: capitalGainsGross,
      exempt: 0,
      taxable: capitalGainsGross,
    },
  ];

  const grossTotalIncome = incomeHeads.reduce((sum, h) => sum + h.gross, 0);
  const totalExemptIncome = incomeHeads.reduce((sum, h) => sum + h.exempt, 0);
  const totalIncome = grossTotalIncome - totalExemptIncome;

  // 2. Compute tax-free threshold (non-residents get 0 threshold)
  const baseThreshold =
    input.residency === "non_resident"
      ? 0
      : clampNonNegativeInt(ruleSet.thresholds[input.category] ?? ruleSet.thresholds.general);

  const eligibleDependents =
    input.residency === "non_resident"
      ? 0
      : Math.min(
          clampNonNegativeInt(input.dependents),
          clampNonNegativeInt(ruleSet.maxDependents)
        );
  const dependentBonus =
    eligibleDependents * clampNonNegativeInt(ruleSet.dependentAddition);

  const threshold = baseThreshold + dependentBonus;

  // 3. Apply slabs (or flat rate for non-residents)
  const breakdown: SlabBreakdownItem[] = [];
  let grossTax = 0;
  let marginalRate = 0;

  if (input.residency === "non_resident") {
    const rate = ruleSet.nonResidentFlatRate;
    const tax = roundBDT((totalIncome * rate) / 100);
    if (totalIncome > 0) {
      breakdown.push({
        label: `Non-resident flat rate (${rate}%)`,
        from: 0,
        to: null,
        amount: totalIncome,
        rate,
        tax,
      });
      grossTax = tax;
      marginalRate = rate;
    }
  } else {
    // Threshold band (0% slab)
    const zeroBandAmount = Math.min(totalIncome, threshold);
    breakdown.push({
      label: "Tax-free threshold (0%)",
      from: 0,
      to: threshold,
      amount: zeroBandAmount,
      rate: 0,
      tax: 0,
    });

    let remaining = Math.max(0, totalIncome - threshold);
    let cursor = threshold;

    for (const slab of ruleSet.slabs) {
      if (remaining <= 0) break;

      const slabWidth = slab.upTo === null ? remaining : clampNonNegativeInt(slab.upTo);
      const amount = Math.min(remaining, slabWidth);
      const to = slab.upTo === null ? null : cursor + slabWidth;
      const tax = roundBDT((amount * slab.rate) / 100);

      breakdown.push({
        label:
          slab.upTo === null
            ? `Remaining income (${slab.rate}%)`
            : `Next ৳${slabWidth.toLocaleString("en-IN")} (${slab.rate}%)`,
        from: cursor,
        to,
        amount,
        rate: slab.rate,
        tax,
      });

      grossTax += tax;
      marginalRate = slab.rate;
      remaining -= amount;
      cursor += amount;
    }
  }

  const taxableIncome = Math.max(0, totalIncome - threshold);

  // 4. Compute investment rebate (residents only; eligible investments respect individual limits)
  const limitMap = new Map<string, number>();
  for (const opt of ruleSet.eligibleInvestments) {
    if (opt.limit !== undefined && opt.limit > 0) {
      limitMap.set(opt.key, clampNonNegativeInt(opt.limit));
    }
  }

  let totalInvestment = 0;
  let eligibleInvestment = 0;
  for (const item of input.investments) {
    const amt = clampNonNegativeInt(item.amount);
    totalInvestment += amt;
    const limit = limitMap.get(item.key);
    eligibleInvestment += limit !== undefined ? Math.min(amt, limit) : amt;
  }

  const byTaxableIncomePct = roundBDT(
    (totalIncome * ruleSet.rebate.pctOfTaxableIncome) / 100
  );
  const byInvestmentPct = roundBDT(
    (eligibleInvestment * ruleSet.rebate.pctOfInvestment) / 100
  );
  const rebateCap = clampNonNegativeInt(ruleSet.rebate.cap);

  const rawRebate =
    input.residency === "non_resident" || totalIncome <= threshold
      ? 0
      : Math.min(byTaxableIncomePct, byInvestmentPct, rebateCap);
  const rebateApplied = Math.min(grossTax, Math.max(0, rawRebate));

  const rebate: RebateBreakdown = {
    totalInvestment,
    eligibleInvestment,
    byTaxableIncomePct,
    byInvestmentPct,
    cap: rebateCap,
    applied: rebateApplied,
  };

  // 5. Net tax before minimum tax
  const netTaxBeforeMinimum = Math.max(0, grossTax - rebateApplied);

  // 6. Minimum tax (applies when total income exceeds threshold for residents)
  const locationMinTax = clampNonNegativeInt(
    ruleSet.minimumTax[input.location] ?? ruleSet.minimumTax.other
  );
  const isTaxpayer = input.residency === "resident" && totalIncome > threshold;
  const minimumTaxApplied = isTaxpayer && netTaxBeforeMinimum < locationMinTax;
  const taxAfterMinimum = minimumTaxApplied ? locationMinTax : netTaxBeforeMinimum;

  // 7. Surcharge based on net wealth (if enabled in rule set)
  let surchargeRate = 0;
  if (ruleSet.surcharge.enabled && taxAfterMinimum > 0) {
    const netWealth = clampNonNegativeInt(input.netWealth);
    const sorted = [...ruleSet.surcharge.brackets].sort(
      (a, b) => b.minNetWealth - a.minNetWealth
    );
    const matched = sorted.find((b) => netWealth >= b.minNetWealth);
    if (matched) {
      surchargeRate = matched.rate;
    }
  }
  const surcharge = roundBDT((taxAfterMinimum * surchargeRate) / 100);

  // 8. Final net tax and payable/refundable
  const netTax = taxAfterMinimum + surcharge;
  const taxPaid = clampNonNegativeInt(input.taxPaid);
  const payable = netTax - taxPaid;

  const effectiveRate =
    totalIncome > 0 ? Math.round((netTax / totalIncome) * 10000) / 100 : 0;

  return {
    grossTotalIncome,
    totalExemptIncome,
    totalIncome,
    threshold,
    dependentBonus,
    taxableIncome,
    grossTax,
    rebate,
    netTaxBeforeMinimum,
    minimumTax: isTaxpayer ? locationMinTax : 0,
    minimumTaxApplied,
    surchargeRate,
    surcharge,
    netTax,
    taxPaid,
    payable,
    effectiveRate,
    marginalRate,
    incomeHeads,
    breakdown,
  };
}
