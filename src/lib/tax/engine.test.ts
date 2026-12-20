import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { calculateTax } from "./engine.ts";
import type { CalculationInput, TaxRuleSet } from "@/types/tax";

const baseRule: TaxRuleSet = {
  _id: "test-2026-27",
  assessmentYear: "2026-27",
  status: "published",
  effectiveFrom: "2026-07-01",
  effectiveTo: "2027-06-30",
  thresholds: {
    general: 400_000,
    woman: 425_000,
    senior: 425_000,
    disabled: 500_000,
    thirdGender: 500_000,
    freedomFighter: 525_000,
  },
  dependentAddition: 0,
  maxDependents: 0,
  nonResidentFlatRate: 30,
  slabs: [
    { upTo: 100_000, rate: 10 },
    { upTo: 400_000, rate: 15 },
    { upTo: 500_000, rate: 20 },
    { upTo: 2_000_000, rate: 25 },
    { upTo: null, rate: 30 },
  ],
  rebate: {
    pctOfTaxableIncome: 3,
    pctOfInvestment: 15,
    cap: 1_000_000,
  },
  minimumTax: {
    dhakaChattogram: 5_000,
    otherCityCorp: 4_000,
    other: 3_000,
  },
  surcharge: {
    enabled: true,
    brackets: [
      { minNetWealth: 40_000_000, rate: 10 },
      { minNetWealth: 100_000_000, rate: 20 },
    ],
  },
  exemptions: {
    salaryExemptionFraction: 1 / 3,
    salaryExemptionCap: 450_000,
    agriSoleSourceExemption: 200_000,
  },
  eligibleInvestments: [
    { key: "dps", label: "DPS", limit: 120_000 },
    { key: "savingsCert", label: "Sanchayapatra", limit: 500_000 },
    { key: "lifeInsurance", label: "Life Insurance" },
  ],
  sourceNote: "Unit test rule set",
  isVerified: true,
  version: 1,
};

function makeInput(overrides: Partial<CalculationInput> = {}): CalculationInput {
  return {
    assessmentYear: "2026-27",
    category: "general",
    residency: "resident",
    location: "dhakaChattogram",
    dependents: 0,
    income: {
      salary: {
        basic: 0,
        houseRent: 0,
        medical: 0,
        conveyance: 0,
        festivalBonus: 0,
        otherAllowances: 0,
      },
      business: 0,
      rental: 0,
      interestOther: 0,
      agricultural: 0,
      capitalGains: 0,
    },
    investments: [],
    netWealth: 0,
    taxPaid: 0,
    ...overrides,
  };
}

describe("calculateTax engine", () => {
  it("returns zero tax when income is below general threshold", () => {
    const res = calculateTax(
      makeInput({
        income: { ...makeInput().income, business: 350_000 },
      }),
      baseRule
    );
    assert.equal(res.totalIncome, 350_000);
    assert.equal(res.threshold, 400_000);
    assert.equal(res.taxableIncome, 0);
    assert.equal(res.grossTax, 0);
    assert.equal(res.minimumTaxApplied, false);
    assert.equal(res.netTax, 0);
  });

  it("applies progressive slabs accurately for business income of 1,500,000", () => {
    // Threshold 400k -> 0
    // Next 100k @ 10% = 10,000
    // Next 400k @ 15% = 60,000
    // Next 500k @ 20% = 100,000
    // Next 100k @ 25% = 25,000
    // Total gross tax = 195,000
    const res = calculateTax(
      makeInput({
        income: { ...makeInput().income, business: 1_500_000 },
      }),
      baseRule
    );
    assert.equal(res.taxableIncome, 1_100_000);
    assert.equal(res.grossTax, 195_000);
    assert.equal(res.marginalRate, 25);
    assert.equal(res.netTax, 195_000);
    assert.equal(res.effectiveRate, 13);
  });

  it("applies salary exemption as min(1/3 gross, 450,000)", () => {
    const res = calculateTax(
      makeInput({
        income: {
          ...makeInput().income,
          salary: {
            basic: 1_200_000,
            houseRent: 400_000,
            medical: 100_000,
            conveyance: 100_000,
            festivalBonus: 200_000,
            otherAllowances: 0,
          },
        },
      }),
      baseRule
    );
    assert.equal(res.grossTotalIncome, 2_000_000);
    assert.equal(res.totalExemptIncome, 450_000);
    assert.equal(res.totalIncome, 1_550_000);
  });

  it("applies investment rebate respecting per-item limit and 3-way minimum", () => {
    // Total income = 1,000,000 -> 3% = 30,000
    // DPS 200,000 capped to 120,000 -> 15% = 18,000
    // Applied rebate = min(30,000, 18,000, 1,000,000) = 18,000
    const res = calculateTax(
      makeInput({
        income: { ...makeInput().income, business: 1_000_000 },
        investments: [{ key: "dps", amount: 200_000 }],
      }),
      baseRule
    );
    assert.equal(res.rebate.eligibleInvestment, 120_000);
    assert.equal(res.rebate.byTaxableIncomePct, 30_000);
    assert.equal(res.rebate.byInvestmentPct, 18_000);
    assert.equal(res.rebate.applied, 18_000);
    assert.equal(res.netTax, res.grossTax - 18_000);
  });

  it("applies location-based minimum tax when net tax is lower", () => {
    // Income 410,000 -> taxable 10,000 @ 10% = 1,000 < 5,000 Dhaka min tax
    const res = calculateTax(
      makeInput({
        location: "dhakaChattogram",
        income: { ...makeInput().income, business: 410_000 },
      }),
      baseRule
    );
    assert.equal(res.grossTax, 1_000);
    assert.equal(res.minimumTaxApplied, true);
    assert.equal(res.netTax, 5_000);
  });

  it("charges flat non-resident rate with zero threshold and no rebate", () => {
    const res = calculateTax(
      makeInput({
        residency: "non_resident",
        income: { ...makeInput().income, business: 500_000 },
        investments: [{ key: "lifeInsurance", amount: 100_000 }],
      }),
      baseRule
    );
    assert.equal(res.threshold, 0);
    assert.equal(res.rebate.applied, 0);
    assert.equal(res.grossTax, 150_000);
    assert.equal(res.netTax, 150_000);
  });

  it("applies net wealth surcharge and deducts TDS/advance tax", () => {
    const res = calculateTax(
      makeInput({
        income: { ...makeInput().income, business: 1_500_000 },
        netWealth: 50_000_000, // 10% surcharge
        taxPaid: 200_000,
      }),
      baseRule
    );
    assert.equal(res.grossTax, 195_000);
    assert.equal(res.surchargeRate, 10);
    assert.equal(res.surcharge, 19_500);
    assert.equal(res.netTax, 214_500);
    assert.equal(res.payable, 14_500);
  });

  it("gives woman and disabled categories higher thresholds", () => {
    const woman = calculateTax(
      makeInput({ category: "woman", income: { ...makeInput().income, business: 420_000 } }),
      baseRule
    );
    const disabled = calculateTax(
      makeInput({ category: "disabled", income: { ...makeInput().income, business: 490_000 } }),
      baseRule
    );
    assert.equal(woman.netTax, 0);
    assert.equal(disabled.netTax, 0);
  });

  it("applies sole-source agricultural exemption only when no other income", () => {
    const sole = calculateTax(
      makeInput({ income: { ...makeInput().income, agricultural: 500_000 } }),
      baseRule
    );
    const mixed = calculateTax(
      makeInput({ income: { ...makeInput().income, agricultural: 500_000, business: 100_000 } }),
      baseRule
    );
    assert.equal(sole.totalExemptIncome, 200_000);
    assert.equal(sole.totalIncome, 300_000);
    assert.equal(mixed.totalExemptIncome, 0);
    assert.equal(mixed.totalIncome, 600_000);
  });
});
