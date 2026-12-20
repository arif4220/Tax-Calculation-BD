export type TaxpayerCategory =
  | "general"
  | "woman"
  | "senior"
  | "disabled"
  | "thirdGender"
  | "freedomFighter";

export type ResidencyStatus = "resident" | "non_resident";

export type TaxLocation = "dhakaChattogram" | "otherCityCorp" | "other";

export type RuleSetStatus = "draft" | "published" | "archived";

export type UserRole = "user" | "super_admin";

export type UserStatus = "active" | "suspended" | "deleted";

export interface TaxSlabRule {
  /** Width of this slab in integer BDT. null means remainder (no upper cap). */
  upTo: number | null;
  /** Percentage rate as an integer or decimal (e.g., 10 for 10%). */
  rate: number;
}

export interface RebateRule {
  /** Max rebate as % of taxable income (e.g., 3 for 3%). */
  pctOfTaxableIncome: number;
  /** Max rebate as % of eligible investment (e.g., 15 for 15%). */
  pctOfInvestment: number;
  /** Absolute maximum rebate cap in integer BDT. */
  cap: number;
}

export interface MinimumTaxRule {
  dhakaChattogram: number;
  otherCityCorp: number;
  other: number;
}

export interface SurchargeBracket {
  /** Minimum net wealth in BDT for this bracket to apply. */
  minNetWealth: number;
  /** Percentage of net tax charged as surcharge. */
  rate: number;
}

export interface SurchargeRule {
  enabled: boolean;
  /** Flat surcharge brackets based on declared net wealth. */
  brackets: SurchargeBracket[];
}

export interface EligibleInvestmentOption {
  key: string;
  label: string;
  /** Optional annual limit in integer BDT. */
  limit?: number;
}

export interface ExemptionRule {
  /** Max exemption fraction for salary allowances (e.g. 1/3). */
  salaryExemptionFraction: number;
  /** Max absolute salary exemption in BDT (e.g. 450000). */
  salaryExemptionCap: number;
  /** Agricultural income exemption when agri is the sole source (in BDT). */
  agriSoleSourceExemption: number;
}

export interface TaxRuleSet {
  _id?: string;
  assessmentYear: string; // e.g., "2026-27"
  status: RuleSetStatus;
  effectiveFrom: string; // ISO date
  effectiveTo: string; // ISO date
  thresholds: {
    general: number;
    woman: number;
    senior: number;
    disabled: number;
    thirdGender: number;
    freedomFighter: number;
  };
  /** Extra threshold per eligible dependent (0 if not granted by rule set). */
  dependentAddition: number;
  /** Maximum number of dependents eligible for extra threshold. */
  maxDependents: number;
  /** Non-resident flat rate percentage (applied on total income without threshold). */
  nonResidentFlatRate: number;
  slabs: TaxSlabRule[];
  rebate: RebateRule;
  minimumTax: MinimumTaxRule;
  surcharge: SurchargeRule;
  exemptions: ExemptionRule;
  eligibleInvestments: EligibleInvestmentOption[];
  sourceNote: string;
  verifiedBy?: string;
  verifiedAt?: string;
  isVerified: boolean;
  version: number;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SalaryBreakdownInput {
  basic: number;
  houseRent: number;
  medical: number;
  conveyance: number;
  festivalBonus: number;
  otherAllowances: number;
}

export interface InvestmentItemInput {
  key: string;
  amount: number;
}

export interface CalculationInput {
  assessmentYear: string;
  category: TaxpayerCategory;
  residency: ResidencyStatus;
  location: TaxLocation;
  dependents: number;
  income: {
    salary: SalaryBreakdownInput;
    business: number;
    rental: number;
    interestOther: number;
    agricultural: number;
    capitalGains: number;
  };
  investments: InvestmentItemInput[];
  /** Net wealth declared (used only if surcharge rule is enabled). */
  netWealth: number;
  /** Tax already paid / TDS / advance tax in BDT. */
  taxPaid: number;
}

export interface SlabBreakdownItem {
  label: string;
  from: number;
  to: number | null;
  amount: number;
  rate: number;
  tax: number;
}

export interface IncomeHeadSummary {
  key: "salary" | "business" | "rental" | "interestOther" | "agricultural" | "capitalGains";
  label: string;
  gross: number;
  exempt: number;
  taxable: number;
}

export interface RebateBreakdown {
  totalInvestment: number;
  eligibleInvestment: number;
  byTaxableIncomePct: number;
  byInvestmentPct: number;
  cap: number;
  applied: number;
}

export interface CalculationResult {
  grossTotalIncome: number;
  totalExemptIncome: number;
  totalIncome: number; // taxable gross before threshold
  threshold: number;
  dependentBonus: number;
  taxableIncome: number; // income above threshold
  grossTax: number;
  rebate: RebateBreakdown;
  netTaxBeforeMinimum: number;
  minimumTax: number;
  minimumTaxApplied: boolean;
  surchargeRate: number;
  surcharge: number;
  netTax: number;
  taxPaid: number;
  payable: number; // positive = due, negative = refundable
  effectiveRate: number; // percentage rounded to 2 decimal places
  marginalRate: number; // highest slab rate reached
  incomeHeads: IncomeHeadSummary[];
  breakdown: SlabBreakdownItem[];
}

export interface SavedCalculation {
  _id: string;
  userId: string;
  title: string;
  assessmentYear: string;
  ruleSetId: string;
  ruleSetVersion: number;
  input: CalculationInput;
  result: CalculationResult;
  status: "draft" | "final";
  createdAt: string;
  updatedAt: string;
}

export interface ContentItem {
  _id: string;
  type: "faq" | "testimonial" | "announcement";
  data: Record<string, string | number | boolean>;
  order: number;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  _id: string;
  actorId: string;
  actorEmail?: string;
  action: string;
  entity: string;
  entityId?: string;
  meta?: Record<string, unknown>;
  ip?: string;
  userAgent?: string;
  createdAt: string;
}

export const TAXPAYER_CATEGORY_LABELS: Record<TaxpayerCategory, string> = {
  general: "General Individual",
  woman: "Woman Taxpayer",
  senior: "Senior Citizen (65+)",
  disabled: "Person with Disability",
  thirdGender: "Third Gender",
  freedomFighter: "Gazetted War-Wounded Freedom Fighter",
};

export const TAX_LOCATION_LABELS: Record<TaxLocation, string> = {
  dhakaChattogram: "Dhaka & Chattogram City Corporation",
  otherCityCorp: "Other City Corporation",
  other: "Outside City Corporation (Rest of Country)",
};
