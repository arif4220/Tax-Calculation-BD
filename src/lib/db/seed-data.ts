import type { ContentItem } from "@/types/tax";

export const DEFAULT_CONTENT_ITEMS: Omit<ContentItem, "createdAt" | "updatedAt">[] = [
  {
    _id: "ann-1",
    type: "announcement",
    order: 0,
    published: true,
    data: {
      text: "AY 2026-27 rules are draft estimates based on reported Finance Act 2026 summaries. Verify before filing your NBR return.",
      href: "/calculator",
      cta: "Open Calculator",
    },
  },
  {
    _id: "faq-1",
    type: "faq",
    order: 1,
    published: true,
    data: {
      question: "How accurate are the tax calculations on TaxBD?",
      answer:
        "TaxBD runs a deterministic, integer-BDT progressive slab engine driven by versioned assessment-year rule sets. Because Finance Act 2026 details can change via NBR circulars, always check the rule verification badge and confirm before submitting your official return.",
    },
  },
  {
    _id: "faq-2",
    type: "faq",
    order: 2,
    published: true,
    data: {
      question: "Do I need an account to calculate my income tax?",
      answer:
        "No. The public calculator is completely free for guests and shows your full slab-by-slab breakdown, investment rebate, minimum tax, and effective rate instantly. Create an account when you want to save, compare across years, or export PDF/CSV reports.",
    },
  },
  {
    _id: "faq-3",
    type: "faq",
    order: 3,
    published: true,
    data: {
      question: "How is the salary exemption calculated?",
      answer:
        "Under the active rule set, salary exemptions are calculated as the lower of one-third of gross salary income or the configured annual cap (currently ৳ 4,50,000 in the draft AY 2026-27 rules).",
    },
  },
  {
    _id: "faq-4",
    type: "faq",
    order: 4,
    published: true,
    data: {
      question: "How does the investment tax rebate work?",
      answer:
        "Your rebate is the lowest of: (a) 3% of total taxable income before threshold, (b) 15% of your eligible investment (respecting per-category limits like DPS and Sanchayapatra), and (c) the absolute cap of ৳ 10,00,000.",
    },
  },
  {
    _id: "faq-5",
    type: "faq",
    order: 5,
    published: true,
    data: {
      question: "Will my saved calculations change when tax rules are updated?",
      answer:
        "Never. Every saved calculation records the exact rule-set ID and version used when you saved it, along with the full computed breakdown, so historical returns remain reproducible.",
    },
  },
  {
    _id: "test-1",
    type: "testimonial",
    order: 1,
    published: true,
    data: {
      quote:
        "I used to dread every November calculating my slab tax in a messy spreadsheet. TaxBD showed me I was leaving ৳ 18,000 in rebate on the table.",
      author: "Tanvir Ahmed",
      role: "Software Engineer, Dhaka",
    },
  },
  {
    _id: "test-2",
    type: "testimonial",
    order: 2,
    published: true,
    data: {
      quote:
        "The side-by-side comparison feature made it effortless to explain DPS and Sanchayapatra options to my whole team.",
      author: "Nusrat Jahan",
      role: "Finance Manager, Chattogram",
    },
  },
  {
    _id: "test-3",
    type: "testimonial",
    order: 3,
    published: true,
    data: {
      quote:
        "Clean interface, instant lakh/crore formatting, and a crystal-clear slab breakdown I can export straight to PDF for my records.",
      author: "Mahmudul Hasan",
      role: "Independent Consultant, Sylhet",
    },
  },
];
