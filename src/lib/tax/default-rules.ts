import ay202627 from "../../../seed/tax-rules/ay-2026-27.json";
import ay202728 from "../../../seed/tax-rules/ay-2027-28.json";
import ay202829 from "../../../seed/tax-rules/ay-2028-29.json";
import type { TaxRuleSet } from "@/types/tax";

export const DEFAULT_TAX_RULES: TaxRuleSet[] = [
  { ...(ay202627 as TaxRuleSet), _id: "seed-2026-27" },
  { ...(ay202728 as TaxRuleSet), _id: "seed-2027-28" },
  { ...(ay202829 as TaxRuleSet), _id: "seed-2028-29" },
];

export const DEFAULT_ACTIVE_RULE: TaxRuleSet = DEFAULT_TAX_RULES[0];

export function getDefaultRuleByYear(assessmentYear: string): TaxRuleSet {
  return (
    DEFAULT_TAX_RULES.find((r) => r.assessmentYear === assessmentYear) ??
    DEFAULT_ACTIVE_RULE
  );
}
