import { z } from "zod";

const nonNegativeAmount = z.coerce
  .number()
  .finite()
  .min(0, "Must be 0 or greater")
  .max(10_000_000_000, "Amount is unrealistically large")
  .transform((v) => Math.round(v));

export const taxpayerCategorySchema = z.enum([
  "general",
  "woman",
  "senior",
  "disabled",
  "thirdGender",
  "freedomFighter",
]);

export const residencySchema = z.enum(["resident", "non_resident"]);

export const taxLocationSchema = z.enum([
  "dhakaChattogram",
  "otherCityCorp",
  "other",
]);

export const calculationInputSchema = z.object({
  assessmentYear: z.string().regex(/^\d{4}-\d{2}$/, "Use format YYYY-YY"),
  category: taxpayerCategorySchema,
  residency: residencySchema,
  location: taxLocationSchema,
  dependents: z.coerce.number().int().min(0).max(20).default(0),
  income: z.object({
    salary: z.object({
      basic: nonNegativeAmount.default(0),
      houseRent: nonNegativeAmount.default(0),
      medical: nonNegativeAmount.default(0),
      conveyance: nonNegativeAmount.default(0),
      festivalBonus: nonNegativeAmount.default(0),
      otherAllowances: nonNegativeAmount.default(0),
    }),
    business: nonNegativeAmount.default(0),
    rental: nonNegativeAmount.default(0),
    interestOther: nonNegativeAmount.default(0),
    agricultural: nonNegativeAmount.default(0),
    capitalGains: nonNegativeAmount.default(0),
  }),
  investments: z
    .array(
      z.object({
        key: z.string().min(1).max(64),
        amount: nonNegativeAmount,
      })
    )
    .default([]),
  netWealth: nonNegativeAmount.default(0),
  taxPaid: nonNegativeAmount.default(0),
});

export const saveCalculationSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(1, "Title is required").max(120),
  status: z.enum(["draft", "final"]).default("final"),
  input: calculationInputSchema,
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  phone: z.string().trim().max(25).optional().or(z.literal("")),
  tin: z
    .string()
    .trim()
    .regex(/^\d{12}$/, "TIN must be exactly 12 digits")
    .optional()
    .or(z.literal("")),
  category: taxpayerCategorySchema.default("general"),
  residency: residencySchema.default("resident"),
  location: taxLocationSchema.default("dhakaChattogram"),
});

export const preferencesUpdateSchema = z.object({
  theme: z.enum(["light", "dark", "system"]).default("system"),
  language: z.enum(["en", "bn"]).default("en"),
  emailNotifications: z.boolean().default(true),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
    email: z.string().trim().email("Enter a valid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const taxRuleSetSchema = z.object({
  assessmentYear: z.string().regex(/^\d{4}-\d{2}$/, "Use format YYYY-YY"),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  effectiveFrom: z.string().min(8),
  effectiveTo: z.string().min(8),
  thresholds: z.object({
    general: nonNegativeAmount,
    woman: nonNegativeAmount,
    senior: nonNegativeAmount,
    disabled: nonNegativeAmount,
    thirdGender: nonNegativeAmount,
    freedomFighter: nonNegativeAmount,
  }),
  dependentAddition: nonNegativeAmount.default(0),
  maxDependents: z.coerce.number().int().min(0).max(10).default(0),
  nonResidentFlatRate: z.coerce.number().min(0).max(100),
  slabs: z
    .array(
      z.object({
        upTo: z.union([nonNegativeAmount, z.null()]),
        rate: z.coerce.number().min(0).max(100),
      })
    )
    .min(1, "At least one slab is required"),
  rebate: z.object({
    pctOfTaxableIncome: z.coerce.number().min(0).max(100),
    pctOfInvestment: z.coerce.number().min(0).max(100),
    cap: nonNegativeAmount,
  }),
  minimumTax: z.object({
    dhakaChattogram: nonNegativeAmount,
    otherCityCorp: nonNegativeAmount,
    other: nonNegativeAmount,
  }),
  surcharge: z.object({
    enabled: z.boolean(),
    brackets: z.array(
      z.object({
        minNetWealth: nonNegativeAmount,
        rate: z.coerce.number().min(0).max(100),
      })
    ),
  }),
  exemptions: z.object({
    salaryExemptionFraction: z.coerce.number().min(0).max(1),
    salaryExemptionCap: nonNegativeAmount,
    agriSoleSourceExemption: nonNegativeAmount,
  }),
  eligibleInvestments: z
    .array(
      z.object({
        key: z.string().min(1),
        label: z.string().min(1),
        limit: nonNegativeAmount.optional(),
      })
    )
    .default([]),
  sourceNote: z.string().trim().min(1).max(1000),
  isVerified: z.boolean().default(false),
});

export const contentItemSchema = z.object({
  id: z.string().optional(),
  type: z.enum(["faq", "testimonial", "announcement"]),
  order: z.coerce.number().int().min(0).default(0),
  published: z.boolean().default(true),
  data: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])),
});

export const adminUserActionSchema = z.object({
  userId: z.string().min(1),
  action: z.enum(["suspend", "activate", "promote", "demote", "delete"]),
});
