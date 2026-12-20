This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.


# AGENTS.md — Rules & Guides for AI Agents

This file tells every AI coding agent (Claude Code, Codex, Cursor, Copilot, etc.) how to work in this repository.
**Read this file, `REQUIREMENT.md`, and the latest entries in `CHANGELOG.md` before changing anything.**

Project: **Bangladesh Tax Calculation App** — Next.js (App Router, full-stack, no separate backend), React, Tailwind CSS, shadcn/ui, Better Auth, MongoDB.

---

## 0. Prime Directives

1. **`REQUIREMENT.md` is the source of truth.** If code and requirements conflict, stop and ask; don't silently pick one.
2. **Never hardcode tax rules.** Rates, thresholds, rebates, and minimum tax come from a `TaxRuleSet` (see REQUIREMENT §6.3). The calc engine is a pure function.
3. **Never guess tax law.** If a rule is unclear or sources conflict, flag it, leave a `TODO(verify)` and ask. Do not invent rates.
4. **Server-side authorization always.** Hiding a button is not security.
5. **Small, reviewable changes.** One concern per change. No drive-by refactors.
6. **Every change updates the changelog and (when structure changes) the graph** (§5, §6).
7. **Don't break the build.** Before finishing: typecheck, lint, tests, and build must pass.
8. **Ask when ambiguous; don't invent requirements.**

---

## 1. Session Workflow (follow in order)

1. **Orient** — read `AGENTS.md`, `REQUIREMENT.md`, top of `CHANGELOG.md`, and the graph report (`graphify-out/GRAPH_REPORT.md`, see §6). Use the graph before grepping blindly.
2. **Plan** — for anything beyond a trivial edit, write a short plan (files to touch, risks, tests). Confirm if the scope is large.
3. **Implement** — apply the relevant skills in §3.
4. **Verify** — run the checks in §9. Fix failures; don't suppress them.
5. **Document** — add a changelog entry (§5). Update `REQUIREMENT.md` if behavior or scope changed.
6. **Refresh context** — update the graph if files/structure/relationships changed (§6).
7. **Report** — summarize what changed, why, what was verified, and what's left.

---

## 2. Tech Rules (Next.js full-stack)

### 2.1 Architecture
- **Next.js App Router** only. **Server Components by default**; add `"use client"` only for interactivity, hooks, browser APIs, or chart/theme components.
- No separate backend. Use **Server Actions** for mutations from our own UI and **Route Handlers** (`app/api/*`) for webhooks, exports, and Better Auth.
- Keep data access in `src/lib/db/` and domain logic in `src/lib/<domain>/`. Components never talk to Mongo directly.
- Route groups: `(marketing)`, `(auth)`, `(app)`, `(admin)`. Layout-level guards plus server-side checks in every action.

### 2.2 TypeScript
- `strict: true`. No `any` (use `unknown` + narrowing). No `@ts-ignore` without a comment and a reason.
- Share types from Zod: `type X = z.infer<typeof XSchema>`.

### 2.3 Validation & errors
- **Validate every input on the server with Zod**, even if the client already did.
- Server actions return a typed result: `{ ok: true, data } | { ok: false, error, fieldErrors? }`. Don't throw for expected failures.
- Never leak stack traces, query details, or secrets to the client.

### 2.4 Auth (Better Auth)
- Config in `src/lib/auth/`. Roles: `user`, `super_admin`.
- Use helpers `requireUser()` / `requireSuperAdmin()` at the top of every protected action/handler/page.
- Never trust a role from client input. Read it from the session on the server.
- Rate-limit login/register/reset. Cookies: httpOnly, secure, sameSite.
- The Super Admin is created only by the seed script.

### 2.5 MongoDB
- Single cached client (safe for dev hot-reload). Define indexes in code (see REQUIREMENT §8).
- Use projections; never return password hashes or internal fields.
- Store money as **integers** (BDT or paisa). No float currency math.
- Saved `Calculation` documents store `ruleSetId` + `ruleSetVersion`.
- Soft-delete users; never hard-delete audit logs.

### 2.6 Styling & UI
- **Tailwind + shadcn/ui.** Use design tokens (CSS variables) — no random hex colors in components.
- Support **light / dark / system** via `next-themes`; avoid theme flash (`suppressHydrationWarning` on `<html>`, theme script).
- Use **Sonner** toasts for every mutation outcome (success / error / promise loading).
- Every data view needs **loading (skeleton), empty, and error** states.
- Mobile-first, keyboard-accessible, WCAG AA contrast, respect `prefers-reduced-motion`.
- Currency formatting through one shared helper (`Intl.NumberFormat('en-BD')`, lakh/crore grouping).
- Charts via shadcn chart / Recharts; colors from tokens, readable in both themes.

### 2.7 Performance & SEO
- Prefer server rendering, streaming, and `next/image`, `next/font`.
- Keep client bundles small; lazy-load heavy chart components.
- Metadata, OpenGraph, sitemap, robots on public pages.

### 2.8 Security
- No secrets in client code. Only `NEXT_PUBLIC_*` is exposed. Validate env with Zod at startup.
- Sanitize anything rendered from admin-managed content. No `dangerouslySetInnerHTML` without sanitization.
- Never log income, TIN, tokens, or passwords.
- Add audit-log entries for admin actions (role change, suspend, rule publish).

### 2.9 Testing
- Tax engine: **unit tests required** (≥ 95% coverage), including edge cases: exactly at threshold, each slab boundary, each category, rebate caps, minimum tax, zero income, very high income.
- Auth/role guards: integration tests proving a `user` cannot reach admin routes/actions.
- Core flows: Playwright E2E (register → calculate → save → export; admin → publish rule set).

---

## 3. Skills

A "skill" here is a repeatable discipline an agent must apply when the task matches. If your tool supports installable skills, install the matching ones; if not, follow the rules below as written.

> **Note on names:** the project owner named *Pontyail* and *Unslop*. Their exact upstream definitions weren't available when this file was written, so each is defined below by its working intent. **If you have an official skill/package with these names, it takes precedence; reconcile this section with it and record the change in `CHANGELOG.md`.**

### 3.1 Pontyail (working definition: polish & tail-end quality pass)
Apply at the **end of every task**, before reporting done. Checklist:
- [ ] Typecheck, lint, tests, build all pass (§9).
- [ ] No leftover `console.log`, commented-out code, dead imports, unused files, or stray TODOs (except tracked `TODO(verify)`).
- [ ] Loading / empty / error states exist for new UI.
- [ ] Toast feedback added for new mutations.
- [ ] Light **and** dark mode visually checked.
- [ ] Mobile and desktop layouts checked.
- [ ] Keyboard navigation and focus states work; labels/aria present.
- [ ] Server-side validation and authorization present on new actions.
- [ ] Changelog entry written; graph refreshed if structure changed.

### 3.2 Unslop (remove AI slop)
Apply while writing **code, copy, and UI**. Reject and rewrite anything that looks generic or machine-padded.

**Code**
- No redundant comments that restate the code ("// increment i"). Comment only the *why*.
- No needless abstraction, wrapper components, or helper files used once.
- No defensive code for impossible states; no empty `catch` blocks; no fake/placeholder data left in production paths.
- Don't over-engineer: smallest solution that satisfies `REQUIREMENT.md`.
- Consistent naming; delete dead code instead of commenting it out.

**Copy (landing, toasts, errors, empty states)**
- Plain, specific, human language. Say what happened and what to do next.
- Ban filler: "seamless", "unlock", "elevate", "revolutionize", "supercharge", "in today's fast-paced world", "delve", "leverage", "cutting-edge", "game-changer".
- No exclamation-mark spam, no emoji decoration in product UI, no lorem ipsum.
- Toasts: short and concrete ("Calculation saved", "Couldn't save. Check your connection and retry").

**UI**
- Avoid templated looks: default purple-gradient hero, identical card grids with generic icons, meaningless glassmorphism, stock "feature" blobs.
- Use the design tokens, real spacing rhythm, and real content/data. Every element must earn its place.
- Prefer one strong visual idea per section over decoration.

### 3.3 Next.js App Router Craft
- Choose Server vs Client Components deliberately; push `"use client"` to leaf components.
- Use `loading.tsx`, `error.tsx`, `not-found.tsx`, and Suspense boundaries.
- Cache/revalidate intentionally (`revalidatePath` / `revalidateTag` after mutations).
- Server Actions: validate, authorize, return typed results, revalidate.

### 3.4 shadcn/ui + Tailwind Design System
- Add components via the shadcn CLI; customize through tokens and variants, don't fork randomly.
- Compose, don't duplicate: extract shared patterns into `components/` once used 3+ times.
- Keep class lists tidy (`cn()` helper, `cva` for variants).

### 3.5 Better Auth & Authorization
- Centralize guards; test them. See §2.4.
- Treat session/role checks as part of the feature, not an afterthought.

### 3.6 MongoDB Data Modeling
- Model per access pattern; add indexes with the feature that needs them.
- Version rule sets; never mutate a published rule set in place — publish a new version.

### 3.7 Tax Domain Accuracy
- Engine is a pure function: `calculateTax(input, ruleSet) → result`.
- Integer money, documented rounding, full breakdown output.
- Cite the source (Finance Act section / NBR circular) in rule-set `sourceNote`.
- Rules last-verified date is shown in the UI. Unverified data must not ship.

### 3.8 Data Visualization
- One clear message per chart; correct chart type (trend → line, composition → donut/stacked, comparison → bar).
- Labeled axes, tooltips, units (৳), legends where needed, accessible colors in both themes.
- Handle empty and loading states.

### 3.9 Accessibility
- Semantic HTML first; ARIA only to fill gaps.
- Visible focus rings, ≥ 4.5:1 text contrast, forms with labels and error association.

### 3.10 Testing Discipline
- Write the test with (or before) the logic for tax and auth code.
- Fix root causes; never delete or weaken a failing test to go green.

### 3.11 Git & Commit Hygiene
- Conventional Commits: `feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`, `perf:`, `style:`.
- One logical change per commit. Reference the changelog entry in the PR description.
- Never commit secrets, `.env`, build output, or `graphify-out/cache` if ignored (§6.4).

---

## 4. Definition of Done

A task is done only when **all** are true:

- [ ] Meets the relevant section of `REQUIREMENT.md`
- [ ] Pontyail checklist (§3.1) passes
- [ ] Unslop review (§3.2) passes
- [ ] Tests added/updated and passing
- [ ] `CHANGELOG.md` updated (§5)
- [ ] Graph refreshed if structure changed (§6)
- [ ] No new warnings, no secrets, no console noise

---

## 5. Changelog Rules (`CHANGELOG.md`)

Format: [Keep a Changelog](https://keepachangelog.com) + [Semantic Versioning](https://semver.org).

**Every task that changes behavior, structure, dependencies, config, or docs must add an entry under `## [Unreleased]`.** Do it in the same change, not later.

### Template
```md
# Changelog

## [Unreleased]
### Added
- ...
### Changed
- ...
### Fixed
- ...
### Removed
- ...
### Security
- ...

## [0.1.0] - 2026-12-20
### Added
- Project scaffold: Next.js, Tailwind, shadcn/ui, theming.
```

### Rules
- Newest on top. Dates are `YYYY-MM-DD`.
- Write for humans: what changed and why it matters, not file lists.
- One line per change; link PR/issue if available.
- **Always** log: tax rule changes (with assessment year + source), schema/index changes, auth/permission changes, new env vars, dependency upgrades, breaking changes.
- Tax rule changes also record who verified them and against which document.
- On release: move `[Unreleased]` items into a new version heading and bump the version in `package.json`.
- Never rewrite history of released entries.

---

## 6. Context Tracking with Graphify

Graphify builds a knowledge graph of the repo (code, docs, relationships) so agents can navigate with far fewer tokens than reading every file. Use it to **keep context across sessions**.

> Commands and output paths can differ between versions. Check the tool's current docs (`graphify --help` or its README) and adjust this section if they differ; then log the change in `CHANGELOG.md`.

### 6.1 Setup (once)
1. Install Graphify per its official instructions and register it with your agent tool.
2. Run an initial build from the repo root: `/graphify .` (agent skill) or the equivalent CLI command.
3. Commit the graph report so every agent and teammate starts with the same map.

### 6.2 Read first
- Before exploring the codebase, read `graphify-out/GRAPH_REPORT.md` (key modules, hubs, relationships) and query the graph for the area you'll touch.
- Prefer graph queries over scanning many files. Open source files only for the parts you will edit.

### 6.3 Refresh triggers
Update the graph (incremental update if supported, otherwise rebuild) after:
- Adding, deleting, moving, or renaming files/modules.
- Changing public interfaces, routes, schemas, or major dependencies.
- Editing `REQUIREMENT.md` or `AGENTS.md`.
- Finishing any milestone.

### 6.4 What to commit
- **Commit:** the graph report and the graph data needed to load it.
- **Ignore:** caches and heavy/temporary artifacts (add to `.gitignore`), e.g. `graphify-out/cache/`.

### 6.5 Session handoff note
At the end of each session, append a short note to `docs/CONTEXT.md`:

```md
## 2026-12-20 — <short title>
- Done: ...
- In progress: ...
- Next: ...
- Decisions: ... (why)
- Open questions: ...
- Verify: ... (e.g., tax rule X awaiting sign-off)
```

Keep it brief (≤ 10 lines). Next session: read `docs/CONTEXT.md` → graph report → `CHANGELOG.md` → `REQUIREMENT.md`.

### 6.6 Decision records
For significant choices (library swap, data-model change, auth approach), add `docs/adr/NNNN-title.md` with: context, decision, alternatives, consequences. Link it from the changelog entry.

---

## 7. Do / Don't Quick Reference

| Do | Don't |
|---|---|
| Read `REQUIREMENT.md` + graph first | Start coding from assumptions |
| Keep tax rules in versioned data | Hardcode slabs/thresholds in UI or logic |
| Validate + authorize on the server | Rely on client checks or hidden buttons |
| Use tokens, shadcn, Sonner | Invent one-off colors/toasts/components |
| Test the tax engine thoroughly | Ship math without boundary tests |
| Write specific, human copy | Use filler marketing words |
| Update changelog + graph | Leave context to rot |
| Ask when tax law is unclear | Guess rates or rebates |

---

## 8. Commands (adjust to the repo's `package.json`)

```bash
pnpm dev            # run locally
pnpm typecheck      # tsc --noEmit
pnpm lint           # eslint
pnpm test           # unit + integration (vitest)
pnpm test:e2e       # playwright
pnpm build          # production build
pnpm seed           # super admin + verified tax rule sets
```

Use the package manager already in the repo (check the lockfile). Don't mix managers.

---

## 9. Pre-Finish Checks

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

If any step fails, fix the cause. Do not disable rules, skip tests, or lower thresholds to pass.

---

## 10. When to Stop and Ask

- Tax rules are ambiguous, outdated, or sources conflict.
- A change would alter roles, permissions, or the data model.
- A requirement seems wrong, missing, or contradictory.
- A task needs a new paid service, new dependency category, or secrets.
- You're about to delete data, rewrite history, or make a breaking change.
