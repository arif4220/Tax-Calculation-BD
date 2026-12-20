import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { Navbar } from "@/components/marketing/navbar";
import { Footer } from "@/components/marketing/footer";
import { MiniCalculator } from "@/components/marketing/mini-calculator";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  getActiveRuleForYear,
  getPublicStats,
  getPublishedContent,
} from "@/lib/db/repositories";
import { DEFAULT_ACTIVE_RULE } from "@/lib/tax/default-rules";
import { formatBDT } from "@/lib/utils/format";

const CAPABILITIES = [
  {
    title: "Progressive slab ledger",
    body: "Every taka mapped across the tax-free threshold, progressive slabs, wealth surcharge, and location minimum tax using integer BDT arithmetic.",
  },
  {
    title: "Three-way investment rebate",
    body: "Evaluates the statutory minimum across taxable income percentage, eligible investments with per-category limits, and the annual cap.",
  },
  {
    title: "Reproducible history",
    body: "Saved calculations store the exact assessment-year rule set version used, so past filings never shift when rates change.",
  },
  {
    title: "Side-by-side comparison",
    body: "Compare up to four scenarios or assessment years together to see how DPS, Sanchayapatra, or income changes affect payable tax.",
  },
  {
    title: "Print and CSV exports",
    body: "Produce a clean print-ready PDF statement or download a spreadsheet-ready CSV breakdown in one click.",
  },
  {
    title: "Light and dark reading modes",
    body: "Warm paper light theme for daylight work and neutral graphite dark theme for evening return planning.",
  },
];

const STEPS = [
  {
    n: "1",
    title: "Set taxpayer profile",
    body: "Choose the assessment year, category, residency status, and city corporation.",
  },
  {
    n: "2",
    title: "Enter income heads",
    body: "Add salary allowances, business, rental, interest, agricultural, or capital gains.",
  },
  {
    n: "3",
    title: "Add investments and TDS",
    body: "Include DPS, Sanchayapatra, life insurance, and tax already deducted at source.",
  },
  {
    n: "4",
    title: "Review, save, export",
    body: "Read the slab ledger, save versions to your account, or export PDF and CSV.",
  },
];

async function LandingDynamicContent() {
  const [activeRule, contentItems, stats] = await Promise.all([
    getActiveRuleForYear(),
    getPublishedContent(),
    getPublicStats(),
  ]);

  const announcement = contentItems.find((c) => c.type === "announcement");
  const faqs = contentItems.filter((c) => c.type === "faq");
  const testimonials = contentItems.filter((c) => c.type === "testimonial");

  return (
    <>
      {/* Quiet top note if present */}
      {announcement && (
        <div className="border-b border-border bg-secondary/50 px-4 py-2 text-center text-[13px] text-text-secondary">
          <span>{String(announcement.data.text || "")}</span>
          {announcement.data.href && (
            <Link
              href={String(announcement.data.href)}
              className="ml-2 text-foreground underline underline-offset-4 hover:text-primary transition-colors duration-150"
            >
              {String(announcement.data.cta || "Calculator")}
            </Link>
          )}
        </div>
      )}

      {/* Asymmetric Split Hero */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-6 space-y-6">
              <p className="font-mono text-[12px] text-muted-foreground">
                AY {activeRule.assessmentYear} · rule set v{activeRule.version}
                {!activeRule.isVerified ? " · draft estimate" : ""}
              </p>
              <h1 className="font-serif text-[40px] sm:text-[56px] font-normal leading-[1.06] tracking-[-0.025em] text-foreground">
                Bangladesh income tax, written like a clear ledger
              </h1>
              <p className="max-w-lg text-[17px] leading-[1.6] text-text-secondary">
                Calculate individual tax with exact slab breakdowns, investment
                rebate math, and lakh/crore BDT formatting. Save plans across
                years or run an estimate without signing in.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button size="lg" variant="accent" asChild>
                  <Link href="/calculator">
                    Calculate tax
                    <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="/register">Save plans free</Link>
                </Button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <MiniCalculator ruleSet={activeRule} />
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Stats Row */}
      <section className="border-b border-border">
        <div className="mx-auto grid max-w-6xl grid-cols-1 divide-y divide-border px-4 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-6 lg:px-8">
          <div className="py-8 sm:pr-8">
            <p className="font-mono text-[28px] font-medium leading-none tabular-nums text-foreground">
              {stats.totalCalculations > 0
                ? stats.totalCalculations.toLocaleString("en-BD")
                : "AY " + activeRule.assessmentYear}
            </p>
            <p className="mt-2 text-[13px] text-muted-foreground">
              {stats.totalCalculations > 0
                ? "Saved calculations"
                : "Active rule schedule"}
            </p>
          </div>
          <div className="py-8 sm:px-8">
            <p className="font-mono text-[28px] font-medium leading-none tabular-nums text-foreground">
              {stats.totalUsers > 0
                ? stats.totalUsers.toLocaleString("en-BD")
                : formatBDT(activeRule.thresholds.general)}
            </p>
            <p className="mt-2 text-[13px] text-muted-foreground">
              {stats.totalUsers > 0
                ? "Registered taxpayers"
                : "General tax-free threshold"}
            </p>
          </div>
          <div className="py-8 sm:pl-8">
            <p className="font-mono text-[28px] font-medium leading-none tabular-nums text-foreground">
              {stats.assessmentYears}
            </p>
            <p className="mt-2 text-[13px] text-muted-foreground">
              Published assessment years
            </p>
          </div>
        </div>
      </section>

      {/* Capabilities — clean editorial grid, no card boxes or tinted icon squares */}
      <section id="features" className="py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-xl mb-14">
            <h2 className="font-serif text-[32px] sm:text-[36px] font-normal leading-[1.15] tracking-[-0.02em]">
              Built for accuracy before return season
            </h2>
            <p className="mt-3 text-[15px] text-text-secondary leading-relaxed">
              No decorative dashboards or hidden assumptions. Every number links back
              to the rule set in force for that assessment year.
            </p>
          </div>

          <div className="grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 border-t border-border pt-10">
            {CAPABILITIES.map((item) => (
              <div key={item.title} className="space-y-2">
                <h3 className="text-[15px] font-medium text-foreground">
                  {item.title}
                </h3>
                <p className="text-[14px] text-text-secondary leading-relaxed">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tax Slabs Ledger */}
      <section id="slabs" className="border-y border-border bg-card py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <h2 className="font-serif text-[32px] sm:text-[36px] font-normal leading-[1.15] tracking-[-0.02em]">
                Tax slabs for AY {activeRule.assessmentYear}
              </h2>
              <p className="mt-2 text-[14px] text-text-secondary max-w-xl">
                Read directly from the active rule set version {activeRule.version}.
                Changes published by the administrator update this table automatically.
              </p>
            </div>
            <Link
              href="/calculator"
              className="text-[14px] text-foreground underline underline-offset-4 hover:text-primary transition-colors duration-150 shrink-0"
            >
              Run a calculation
            </Link>
          </div>

          <div className="grid gap-12 lg:grid-cols-2">
            <div>
              <h3 className="text-[13px] font-medium text-muted-foreground pb-3 border-b border-border">
                Tax-free thresholds
              </h3>
              <dl className="divide-y divide-border text-[14px]">
                {[
                  ["General individual", activeRule.thresholds.general],
                  ["Woman or senior citizen (65+)", activeRule.thresholds.woman],
                  ["Person with disability", activeRule.thresholds.disabled],
                  ["Third gender", activeRule.thresholds.thirdGender],
                  ["Gazetted freedom fighter", activeRule.thresholds.freedomFighter],
                ].map(([label, value]) => (
                  <div key={String(label)} className="flex items-center justify-between py-3.5">
                    <dt className="text-foreground">{label}</dt>
                    <dd className="font-mono tabular-nums text-foreground">
                      {formatBDT(Number(value))}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div>
              <h3 className="text-[13px] font-medium text-muted-foreground pb-3 border-b border-border">
                Progressive slab rates
              </h3>
              <dl className="divide-y divide-border text-[14px]">
                <div className="flex items-center justify-between py-3.5">
                  <dt className="text-foreground">Up to threshold</dt>
                  <dd className="font-mono tabular-nums text-positive">0%</dd>
                </div>
                {activeRule.slabs.map((slab, idx) => (
                  <div key={idx} className="flex items-center justify-between py-3.5">
                    <dt className="text-foreground">
                      {slab.upTo === null
                        ? "Remaining taxable income"
                        : `Next ${formatBDT(slab.upTo)}`}
                    </dt>
                    <dd className="font-mono tabular-nums text-foreground">
                      {slab.rate}%
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          {!activeRule.isVerified && (
            <p className="mt-8 text-[12px] text-warning border-t border-border pt-4">
              {activeRule.sourceNote}
            </p>
          )}
        </div>
      </section>

      {/* Method / How It Works */}
      <section id="how-it-works" className="py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-xl mb-12">
            <h2 className="font-serif text-[32px] font-normal leading-[1.15] tracking-[-0.02em]">
              From gross income to payable balance
            </h2>
          </div>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4 border-t border-border pt-10">
            {STEPS.map((s) => (
              <div key={s.n} className="space-y-2">
                <span className="font-mono text-[12px] text-muted-foreground">
                  {s.n}
                </span>
                <h3 className="text-[15px] font-medium text-foreground">
                  {s.title}
                </h3>
                <p className="text-[14px] text-text-secondary leading-relaxed">
                  {s.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials — quiet quote columns */}
      {testimonials.length > 0 && (
        <section className="border-t border-border py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-serif text-[28px] font-normal tracking-[-0.02em] mb-10">
              Notes from taxpayers
            </h2>
            <div className="grid gap-10 md:grid-cols-3 border-t border-border pt-10">
              {testimonials.map((t) => (
                <figure key={t._id} className="flex flex-col justify-between space-y-5">
                  <blockquote className="text-[15px] text-foreground leading-relaxed">
                    &ldquo;{String(t.data.quote || "")}&rdquo;
                  </blockquote>
                  <figcaption>
                    <p className="text-[14px] font-medium text-foreground">
                      {String(t.data.author || "")}
                    </p>
                    <p className="text-[13px] text-muted-foreground">
                      {String(t.data.role || "")}
                    </p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FAQ */}
      {faqs.length > 0 && (
        <section id="faq" className="border-t border-border bg-card py-20 sm:py-24">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-serif text-[32px] font-normal tracking-[-0.02em] mb-8">
              Common questions
            </h2>
            <Accordion type="single" collapsible className="w-full">
              {faqs.map((item) => (
                <AccordionItem key={item._id} value={item._id}>
                  <AccordionTrigger>
                    {String(item.data.question || "")}
                  </AccordionTrigger>
                  <AccordionContent>
                    {String(item.data.answer || "")}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>
      )}

      {/* Final CTA — quiet, restrained */}
      <section className="border-t border-border py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="font-serif text-[32px] font-normal leading-[1.15] tracking-[-0.02em]">
              Calculate your tax before filing season
            </h2>
            <p className="mt-2 text-[15px] text-text-secondary">
              Use the public calculator without an account, or sign up to save
              comparisons across assessment years.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Button size="lg" variant="accent" asChild>
              <Link href="/calculator">Open calculator</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-6xl px-4 py-20 grid gap-12 lg:grid-cols-12">
              <div className="lg:col-span-6 space-y-4">
                <div className="h-12 w-3/4 rounded bg-secondary" />
                <div className="h-6 w-full rounded bg-secondary" />
              </div>
              <div className="lg:col-span-6">
                <MiniCalculator ruleSet={DEFAULT_ACTIVE_RULE} />
              </div>
            </div>
          }
        >
          <LandingDynamicContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
