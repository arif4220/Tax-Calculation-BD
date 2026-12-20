# REQUIREMENT.md — Bangladesh Tax Calculation App

> Working name: **TaxBD** (rename freely)
> Status: Draft v1 · Owner: Project Owner · Last updated: 2026-12-20

---

## 1. Project Summary

A modern web app that helps Bangladeshi individuals calculate income tax accurately, save and compare calculations, and understand their tax position through charts. It has a public landing page, authentication, a user dashboard, and a Super Admin dashboard with platform-wide statistics.

**Goals**
- Fast, accurate, explainable tax calculation (slab-by-slab breakdown).
- Registered users can save, revisit, compare, and export calculations.
- Super Admin can manage users, tax rules, content, and see platform analytics.
- Clean, modern, accessible UI with light/dark themes.

**Non-goals (v1)**
- Filing returns directly with NBR / e-Return integration.
- Corporate tax, VAT, or customs duty calculators (design for extension only).
- Native mobile apps (the web app must be fully responsive).

---

## 2. Tech Stack (fixed)

| Layer | Choice |
|---|---|
| Framework | **Next.js** (App Router) — one codebase, server + frontend, **no separate backend** |
| UI | React, **Tailwind CSS**, **shadcn/ui** |
| Auth | **Better Auth** |
| Database | **MongoDB** (Mongoose or native driver via Better Auth's MongoDB adapter) |
| Charts | Recharts (via shadcn chart components) |
| Toasts | Sonner (shadcn) |
| Theming | `next-themes` (light / dark / system) |
| Validation | Zod (shared client + server schemas) |
| Forms | React Hook Form + Zod resolver |
| Language | TypeScript (strict) |

Server logic lives in **Server Actions** and **Route Handlers** (`app/api/...`). Better Auth is mounted at `app/api/auth/[...all]/route.ts`.

---

## 3. Roles & Permissions

| Capability | Guest | User | Super Admin |
|---|:-:|:-:|:-:|
| View landing page, public calculator (no save) | ✅ | ✅ | ✅ |
| Register / Login | ✅ | — | — |
| Save / edit / delete own calculations | ❌ | ✅ | ✅ |
| Export own calculations (PDF/CSV) | ❌ | ✅ | ✅ |
| View own dashboard & stats | ❌ | ✅ | ✅ |
| View platform-wide stats | ❌ | ❌ | ✅ |
| Manage users (suspend, change role, delete) | ❌ | ❌ | ✅ |
| Manage tax rule sets (rates, thresholds, rebates) | ❌ | ❌ | ✅ |
| Manage landing content (FAQ, testimonials) | ❌ | ❌ | ✅ |
| View audit logs | ❌ | ❌ | ✅ |

- Roles: `user` (default) and `super_admin`.
- The first Super Admin is created by a **seed script** using env vars (`SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD`). Never expose Super Admin creation in the public UI.
- Authorization is enforced **on the server** (middleware + every action/route handler). Hiding UI is never enough.

---

## 4. Pages & Routes

### 4.1 Public
| Route | Purpose |
|---|---|
| `/` | Landing page |
| `/calculator` | Guest-friendly calculator (result shown, saving requires login) |
| `/login`, `/register` | Auth |
| `/forgot-password`, `/reset-password` | Password recovery |
| `/verify-email` | Email verification landing |
| `/privacy`, `/terms` | Legal |

### 4.2 User (authenticated)
| Route | Purpose |
|---|---|
| `/dashboard` | Overview: latest result, KPIs, charts |
| `/dashboard/calculations` | List, search, filter saved calculations |
| `/dashboard/calculations/new` | Create calculation |
| `/dashboard/calculations/[id]` | Detail + breakdown + export |
| `/dashboard/compare` | Compare two or more calculations / years |
| `/dashboard/profile` | Profile, TIN, taxpayer category, password |
| `/dashboard/settings` | Theme, language, notifications |

### 4.3 Super Admin
| Route | Purpose |
|---|---|
| `/admin` | Platform overview & analytics |
| `/admin/users` | User management |
| `/admin/tax-rules` | Versioned tax rule sets by assessment year |
| `/admin/calculations` | Aggregate/anonymized calculation insights |
| `/admin/content` | Landing content (FAQ, testimonials, announcements) |
| `/admin/audit-logs` | Security & admin action trail |

---

## 5. Landing Page Sections

1. **Navbar** — logo, anchor links, theme toggle, Login / Get Started.
2. **Hero** — headline, sub-text, primary CTA ("Calculate your tax"), secondary CTA, product preview visual.
3. **Trust strip** — "Based on current NBR rules", assessment-year badge.
4. **Features** — instant slab breakdown, rebate calculation, save & compare, charts, export, dark mode.
5. **How it works** — 3–4 steps.
6. **Live mini-calculator** — income input → instant estimated tax (teaser for the full tool).
7. **Tax slabs explainer** — current slab table, driven by the active rule set (not hardcoded).
8. **Statistics** — animated counters (calculations done, users) from real aggregate data.
9. **Testimonials** — admin-managed.
10. **FAQ** — accordion, admin-managed.
11. **Final CTA** banner.
12. **Footer** — links, disclaimer, contact.

---

## 6. Core Feature: Tax Calculation

### 6.1 Inputs (individual taxpayer)
- Assessment year (default: current active year)
- Taxpayer category: General, Woman, Senior citizen (65+), Person with disability, Third gender, Gazetted war-wounded freedom fighter (as supported by the active rule set)
- Residency: resident / non-resident
- Location (for minimum tax): Dhaka & Chattogram city corporation / other city corporation / rest of country
- Income heads:
  - Salary (basic, house rent, medical, conveyance, festival bonus, other allowances) — with exempt-portion handling
  - Business / profession
  - Rental income
  - Interest / dividend / other sources
  - Agricultural income
  - Capital gains (where applicable)
- Investments eligible for rebate (DPS, savings certificates, life insurance premium, stocks, approved funds, etc.)
- Tax already paid / TDS / advance tax
- Dependents (if the active rule set grants extra threshold)

### 6.2 Calculation Pipeline
1. Compute **total income** per head (apply head-specific exemptions and deductions).
2. Determine **tax-free threshold** by category, assessment year, and any dependent additions.
3. Apply **progressive slab rates** to income above the threshold.
4. Compute **gross tax**.
5. Compute **investment rebate** = lowest of (a) % of taxable income, (b) % of eligible investment, (c) absolute cap — all parameters come from the rule set.
6. Compute **net tax** = gross tax − rebate.
7. Apply **minimum tax** by location if net tax is lower (and the person is a taxpayer under the rules).
8. Apply **surcharge / net-wealth-linked surcharge** if the active rule set includes it.
9. Subtract **tax already paid / TDS** → **payable / refundable**.
10. Output a full **step-by-step breakdown** (each slab, amount taxed, rate, tax).

### 6.3 Rules Must Be Data, Not Code
- Tax parameters live in a **versioned `TaxRuleSet` document** per assessment year (see §8). No rates, thresholds, or caps hardcoded in components.
- A pure, framework-free function `calculateTax(input, ruleSet)` in `src/lib/tax/` does all math. It must be deterministic and fully unit-tested.
- Money is handled in **integer BDT (or paisa)** — no floating-point currency math. Round only at defined steps and document the rounding rule.

### 6.4 ⚠️ Tax Rule Data — MUST BE VERIFIED BEFORE LAUNCH

Bangladesh tax rules changed in the FY2026-27 budget and **sources disagree**. Do **not** treat the values below as final. Confirm against the **Finance Act 2026** and NBR circulars, then seed them via the admin rule-set editor.

What current reporting indicates (as of this document):
- The budget proposal (June 2026) set the general tax-free threshold at **BDT 375,000**, with higher thresholds for women and senior citizens (**BDT 425,000**) and persons with disabilities (**BDT 500,000**).
- Later summaries of the passed **Finance Act 2026** list a general threshold of **BDT 400,000** for AY 2026-27 and 2027-28, rising to **BDT 450,000** (AY 2028-29/2029-30) and **BDT 500,000** (AY 2030-31), with third-gender thresholds of **BDT 525,000** and **BDT 575,000** in later periods.
- The old **5% slab was abolished**.
- Upper slabs reported: **20%** on the next BDT 500,000; **25%** on the next BDT 2,000,000; **30%** on the next BDT 26,400,000; and a top rate of **35% only from AY 2028-29** (income above BDT 30,000,000). The highest rate remains 30% for AY 2026-27 and 2027-28.
- Lower slab percentages (immediately above the threshold), the rebate formula, minimum tax amounts, and surcharge rules **need confirmation** from the Act text.
- Reports describe a multi-year (five-year) rate schedule, so the model must support several assessment years at once.

**Action item:** a developer or tax professional signs off the seed data in `seed/tax-rules/*.json` before release. Show the "rules last verified on" date in the UI.

### 6.5 Disclaimer
The app provides **estimates for informational purposes, not legal or tax advice**. A visible disclaimer appears on results, exports, and the footer.

---

## 7. User & Admin Features

### 7.1 User
- Register with email + password (email verification), login, logout, password reset.
- Optional social login (Google) — Phase 2.
- Create, edit, duplicate, delete calculations; auto-save drafts.
- Compare calculations across assessment years or scenarios ("what if I invest more?").
- Export a calculation as **PDF** and **CSV**.
- Personal dashboard with KPIs and charts (§9).
- Profile with taxpayer category, TIN (optional, validated format, stored carefully).
- Theme and language preferences (English first; Bangla as Phase 2 with i18n-ready strings).

### 7.2 Super Admin
- Platform dashboard with live stats (§9).
- User table: search, filter, sort, paginate; suspend/reactivate; change role; delete (soft delete).
- Tax rule set manager: create a new assessment-year rule set, clone from previous, **draft → published**, with change history and effective dates. Only one published set is active per assessment year.
- Content manager for FAQ, testimonials, and announcement banner.
- Audit log viewer (who did what, when, from which IP).
- Aggregated, **anonymized** calculation analytics (no personal data exposure beyond what's needed).

---

## 8. Data Model (MongoDB)

Better Auth manages `user`, `session`, `account`, `verification`. Extend `user` with `role`, `status`, and profile fields. Collections below are app-owned.

```
User (Better Auth, extended)
  _id, name, email, emailVerified, image,
  role: "user" | "super_admin",
  status: "active" | "suspended" | "deleted",
  profile: { tin?, category, residency, location, phone? },
  preferences: { theme, language },
  createdAt, updatedAt, lastLoginAt

TaxRuleSet
  _id, assessmentYear: "2026-27", status: "draft" | "published" | "archived",
  effectiveFrom, effectiveTo,
  thresholds: { general, woman, senior, disabled, thirdGender, freedomFighter, ... },
  slabs: [{ upTo: number | null, rate: number }],   // upTo null = remainder
  rebate: { pctOfTaxableIncome, pctOfInvestment, cap },
  minimumTax: { dhakaChattogram, otherCityCorp, other },
  surcharge: { ... },
  eligibleInvestments: [{ key, label, limit? }],
  sourceNote, verifiedBy, verifiedAt,
  version, createdBy, createdAt, updatedAt

Calculation
  _id, userId, title, assessmentYear, ruleSetId, ruleSetVersion,
  input: { ... all inputs ... },
  result: { totalIncome, threshold, taxableIncome, grossTax, rebate,
            minimumTaxApplied, netTax, taxPaid, payable, effectiveRate,
            breakdown: [{ from, to, amount, rate, tax }] },
  status: "draft" | "final",
  createdAt, updatedAt

ContentItem        { _id, type: "faq"|"testimonial"|"announcement", data, order, published }
AuditLog           { _id, actorId, action, entity, entityId, meta, ip, userAgent, createdAt }
SiteStat (cache)   { _id, key, value, computedAt }   // optional rollups for fast admin dashboards
```

**Indexes:** `Calculation(userId, createdAt desc)`, `Calculation(assessmentYear)`, `TaxRuleSet(assessmentYear, status)`, `User(email unique)`, `User(role, status)`, `AuditLog(createdAt desc)`.

**Rule:** a saved `Calculation` stores `ruleSetId` + `ruleSetVersion` so old results stay reproducible after rules change.

---

## 9. Statistics, Graphs & Dashboards

### 9.1 User dashboard
- KPI cards: latest net tax, effective tax rate, total rebate claimed, tax payable/refundable.
- **Slab breakdown** — stacked bar or waterfall (income → threshold → slabs → rebate → net tax).
- **Income composition** — donut chart by income head.
- **Year-over-year** — line chart of income vs tax across saved assessment years.
- **Scenario comparison** — grouped bar chart.
- **Rebate utilization** — progress/radial chart (invested vs. maximum eligible).

### 9.2 Super Admin dashboard
- KPI cards: total users, new users (7/30 days), active users, total calculations, avg. effective tax rate.
- **User growth** — area/line chart over time.
- **Calculations per day** — bar chart.
- **Users by taxpayer category / location** — donut/bar.
- **Income-band distribution** — histogram of anonymized total income bands.
- **Top rebate investment types** — horizontal bar.
- **Recent signups** and **recent admin actions** tables.
- Date-range filter on every chart; empty and loading states required.

All charts must be accessible (labels, tooltips, color-safe palette that works in light and dark themes).

---

## 10. UI / UX Requirements

- **Modern, clean, premium look** — generous whitespace, consistent radius, subtle motion, no template-looking defaults.
- shadcn/ui as the component base; extend with a defined **design token set** (CSS variables) for light and dark.
- **Light / Dark / System** theme toggle in navbar and settings; no flash of wrong theme on load.
- **Toasts (Sonner)** for every user action outcome: success, error, loading (promise toasts for async saves), undo where sensible.
- Fully responsive (mobile-first), keyboard accessible, WCAG 2.1 AA contrast.
- Skeleton loaders, empty states, and error boundaries on all data views.
- Forms: inline validation, clear error messages, number inputs formatted for BDT (e.g., `৳ 12,50,000` with lakh/crore grouping via `Intl.NumberFormat('en-BD')`).
- Dashboard shell: collapsible sidebar, top bar with search, user menu, theme toggle.
- Motion: respect `prefers-reduced-motion`.

---

## 11. Authentication & Security Requirements

- Better Auth with email/password, email verification, password reset, session cookies (httpOnly, secure, sameSite).
- Password rules: min 8 chars, strength meter; rate-limit login/register/reset endpoints.
- Route protection via `middleware.ts` **plus** server-side checks (`requireUser()`, `requireSuperAdmin()` helpers) inside every action and handler.
- Validate **all** input with Zod on the server; never trust client data.
- CSRF protection, secure headers (CSP, HSTS, X-Frame-Options), no secrets in client bundles.
- Sensitive fields (TIN, income) are never logged. Audit logs capture admin actions, role changes, rule publication.
- Soft-delete users; support "delete my data" request flow.
- Environment variables validated at boot (Zod) — app fails fast if missing.

---

## 12. Non-Functional Requirements

| Area | Target |
|---|---|
| Performance | LCP < 2.5s on landing; calculator result < 200ms; use Server Components by default |
| Accessibility | WCAG 2.1 AA |
| SEO | Metadata, OpenGraph, sitemap, robots, semantic HTML on landing |
| Reliability | Graceful errors, retry-safe actions, no data loss on draft saves |
| Testing | Unit tests for tax engine (≥ 95% coverage), integration tests for auth + role guards, E2E for core flows (Playwright) |
| Observability | Structured server logs; error tracking hook (e.g., Sentry) optional |
| i18n | English v1; strings externalized to support Bangla later |
| Browser support | Latest 2 versions of Chrome, Edge, Safari, Firefox |

---

## 13. Suggested Folder Structure

```
src/
  app/
    (marketing)/            # landing, legal
    (auth)/login, register, ...
    (app)/dashboard/...     # user area
    (admin)/admin/...       # super admin area
    api/auth/[...all]/route.ts
    api/.../route.ts
  components/
    ui/                     # shadcn
    marketing/ dashboard/ admin/ charts/ forms/
  lib/
    auth/                   # better-auth server + client
    db/                     # mongo client, models
    tax/                    # pure calc engine + tests
    validators/             # zod schemas
    utils/ constants/
  actions/                  # server actions by domain
  hooks/
  types/
seed/                       # super admin + tax rule seeds
docs/                       # graphify output, ADRs
CHANGELOG.md
REQUIREMENT.md
AGENTS.md
```

---

## 14. Environment Variables

```
MONGODB_URI=
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=
NEXT_PUBLIC_APP_URL=
SUPER_ADMIN_EMAIL=
SUPER_ADMIN_PASSWORD=
EMAIL_FROM=
SMTP_HOST= / RESEND_API_KEY=
```

Commit `.env.example` only. Never commit real secrets.

---

## 15. Milestones

1. **Foundation** — Next.js + Tailwind + shadcn setup, theming, layout shell, Mongo connection, env validation.
2. **Auth** — Better Auth, roles, middleware, seed Super Admin, email flows.
3. **Tax engine** — pure calculator, rule-set schema, seed data (verified), full unit tests.
4. **Calculator UI** — guest calculator, breakdown view, save to account.
5. **User dashboard** — calculations CRUD, charts, compare, export.
6. **Landing page** — all sections, live mini-calculator, SEO.
7. **Admin** — dashboard analytics, user mgmt, rule-set manager, content, audit logs.
8. **Polish & QA** — accessibility, performance, E2E tests, security review, deploy.

---

## 16. Acceptance Criteria (high level)

- [ ] A guest can calculate tax and see a correct slab-by-slab breakdown without an account.
- [ ] A registered user can save, edit, compare, and export calculations.
- [ ] Changing the published rule set changes future results without a code change; old saved results stay reproducible.
- [ ] A normal user cannot access any `/admin` route or admin API (verified by tests).
- [ ] Light and dark themes work everywhere with no flash on load.
- [ ] Every mutation shows a toast; every data view has loading, empty, and error states.
- [ ] Admin dashboards show live statistics with working date filters.
- [ ] Tax engine passes the verified test-case table (published in `src/lib/tax/__tests__`).
- [ ] Rule values are signed off against the Finance Act 2026 (see §6.4).

---

## 17. Open Questions

1. Final confirmation of Finance Act 2026 slab rates, thresholds, rebate formula, minimum tax, and surcharge (see §6.4).
2. Is Bangla language needed in v1?
3. Email provider choice (Resend, SMTP, other)?
4. Hosting target (Vercel, VPS, other) and MongoDB hosting (Atlas, self-hosted)?
5. Should salaried-employee specific tools (payslip import, monthly TDS estimator) be in v1 or Phase 2?
6. Do we store TIN, and if so what are the retention and encryption expectations?
