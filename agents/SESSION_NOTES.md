# Session Notes & Project Memory — Denver Spotlight

> Handoff doc for the next agent. Read this first, then the linked docs.
> Last updated: 2026-09-02 (Session 2).

---

## 1. What this project is

**Denver Spotlight** is deployment **#001** of a **white-label Community
Organization website template**, and simultaneously the **front door / data
on-ramp into the Buckets ecosystem**.

- It is a premium, mobile-first community site (events, awards, get-involved,
  support) that any cultural brand can re-skin by editing **one config file**.
- It is engineered so every interaction (form, vote, RSVP, donation) is an
  *event* that can feed Buckets — the larger artist/fan platform built on
  event-sourcing (Passport) + three "Trinity" systems (MediaID DNA, Treasury,
  Coliseum) + content systems (Concierto, Companon, CALS).
- **Greenfield Next.js app** at `~/Desktop/DNVRSPOTLGHT/app`. NOT a port of the
  old CRA app at `~/Desktop/93/my-app` (that's the existing Buckets codebase,
  useful as reference/backend-source-of-truth).

One-liner: *a white-label community site that doubles as a growth funnel and
event on-ramp for Buckets.*

---

## 2. Architecture (the key idea)

**Two layers, decoupled:**

1. **Presentation layer** (this repo, per-org): Next.js 16 · React 19 ·
   Tailwind v4 · ReactBits. Driven entirely by `config/organization.ts`
   (brand, nav, forms, socials, feature flags). Denver Spotlight = config #001.
2. **Buckets protocol layer** (shared, opt-in): Passport → Trinity + content
   systems. The site **emits events** to it and **reads projections** from it.

**The seam that makes this work:** `lib/emitEvent.ts`.
- Phase 1: `emitEvent("inquiry", …)` writes to the operational `inquiries` table.
- Phase 2: when `org.buckets.passport === true`, the SAME call also appends an
  immutable `passport_entries` event — no caller changes. This is "wrap, don't
  replace." Everything Buckets switches on via `org.buckets.*` flags.

**Graceful degradation:** with no env keys set, the form still works in the UI
and the server logs "dev mode" — so the site is testable before Supabase/Resend
exist. See `lib/supabase.ts` (returns `null` when unconfigured) and `lib/email.ts`.

---

## 3. Tech stack (as actually built)

- **Next.js 16.2.9** (App Router, Turbopack) — note: this is newer than common
  training data. Read `node_modules/next/dist/docs/` before writing Next code.
  Gotchas: async `params`, `proxy.ts` replaces `middleware.ts`, `use cache`.
- **React 19.2** · **TypeScript** (strict).
- **Tailwind CSS v4** — CSS-first theming via `@theme` in `app/globals.css`
  (NO `tailwind.config.js`). Brand tokens → utilities (`bg-primary`,
  `font-heading`, `.hero-gradient`).
- **Supabase** (Postgres) — `inquiries` table now; Buckets tables later.
- **Resend** — transactional email (`info@denverspotlight.org`).
- **Vercel** — hosting + `denverspotlight.org`.
- **ReactBits** — component library; used via **placeholder slots** for now
  (full access pending key config + optional MCP). Existing ReactBits components
  also live in the old repo: `~/Desktop/93/my-app/src/components/dnvrspotlight/`
  (CardNav, MagicBento, AnimatedList, ScrollStack, InfiniteMenu, HallOfFame,
  NomineeCard, VotingPage) — portable references for Phase 2.

---

## 4. Work completed (Session 1)

Phase-1 **vertical slice — builds green** (`npm run build` ✓):

- `config/organization.ts` — white-label contract (id, theme, fonts, logos, nav,
  socials, `forms`, `buckets.*` flags all currently false).
- `app/globals.css` — brand tokens (magenta `#E000FF`, black, hero gradient).
- `app/layout.tsx` — Cinzel/Inter/Anton via `next/font`, SEO metadata from config.
- **Homepage** `app/page.tsx`: `components/site/{Header,Footer,SpotlightConnectsBanner}`,
  `components/home/{Hero,OpportunitiesGrid}`. Pinned banner (not a popup).
- **Working form** `/get-involved`: `components/forms/InquiryForm.tsx` →
  `app/api/inquiries/route.ts` → `lib/inquiry.ts` (validate) →
  `lib/emitEvent.ts` (persist) → `lib/email.ts` (Resend).
- Logos renamed web-safe in `public/LOGOS/` (`denver-spotlight-logo.png`,
  `spotlight-connects-logo.png`, + `-2` variants).
- Setup deliverables: `docs/SETUP.Vercel-Supabase-Resend.md`, `.env.example`,
  `supabase/migrations/0001_inquiries.sql`.

Routes built so far: `/`, `/get-involved`, `/api/inquiries`. The nav links to
`/events`, `/events/awards`, `/support`, `/about`, `/contact` — **not yet built**.

---

## 4b. Work completed (Session 2 — 2026-09-02)

- **React Bits Pro wired up.** `components.json` now registers
  `@reactbits-starter` / `@reactbits-pro`. The real registry URL is
  `https://pro.reactbits.dev/api/r/{plan}/{name}.json` — **not** the `/r/…` path
  you would guess; the docs code blocks are client-rendered and unfetchable, so
  this was found by probing. Auth is `Authorization: Bearer ${REACTBITS_LICENSE_KEY}`
  (key lives in `.env.local`, build-time only).
- **Particle Image installed** via the CLI to `components/react-bits/particle-image.tsx`
  (`npx shadcn@latest add @reactbits-starter/particle-image-tw`). Deps added:
  `three`, `@react-three/fiber`, `@types/three`, plus `clsx` + `tailwind-merge`
  for the new `lib/utils.ts` (`cn`).
- **Hero rebuilt** (`components/home/Hero.tsx`): the Spotlight Connects logo
  dissolving into a GPU particle field, in a fixed `aspect-video` panel so the
  shader's cover-crop is predictable on every viewport. Copy now matches the
  client brief ("Connecting Denver's Creative Community", *Upcoming Events* /
  *Get Involved*).
- **`public/LOGOS/spotlight-connects-particle.png`** — generated. **Why it exists:**
  the shader samples `.rgb` and ignores alpha, and the supplied logo is black ink
  on transparent, so it would have rendered as invisible black particles on our
  black background. A pure-Python PNG codec (no Pillow/ImageMagick on this box)
  recolors the black ink to near-white, keeps the magenta accents, and composites
  onto `#050505`. Regenerate with `/tmp/mkparticle.py` logic if the logo changes.
  Exposed as `org.logos.particleSource` — the white-label rule still holds.
- **Client brief extracted** from `Assets/…/Denver Spotlight Website.docx` — full
  nav, per-page copy, the four summer-series dates, six involvement tracks, FAQ.
  This is the authoritative content spec; the docs bundle is the build spec.
- **CMS plan written**: `docs/PLAN.CMS-and-Media-Portal.md` (proposal, not built).
- **Backend briefed for the CMS.** User confirmed 2026-09-02 that migrations live
  in `~/Desktop/DNVRSPOTLGHTSB/SPOTLGHTSB` (authoritative; this repo keeps a synced
  copy). Wrote `SPOTLGHTSB/AGENT_BRIEF.CMS.md` — auth/roles, content + media schema
  (migrations 0003–0009), Storage buckets with signed direct uploads, org-scoped
  RLS, acceptance criteria, and the contract changes the frontend must match
  (`@supabase/ssr` per-request client, `revalidateTag` mapping, new `emitEvent`
  types). Also fixed that repo's `CLAUDE.md` pointer to a non-existent
  `AGENT_BRIEF.md` — the Phase-1/2 brief is actually `Z.md`.
- **Client decisions captured (2026-09-02):** Artist Fund = **QR + Cash App link**,
  no payment processing (so: no PCI scope, no donations table — totals live in
  Cash App and we won't have them). Awards voting **in scope**, but **crowd voting
  for favorite performer at the final Spotlight Connects event comes first** —
  team enters performers with photo/bio/sample-content links, audience votes live.
- **⚠️ Real deadline: Sep 17, 2026.** The docx states no year, but the promo files
  are dated 2026-06-17 (day before the Jun 18 kickoff), so the series is 2026 and
  the final event is ~2 weeks out. Voting therefore jumps ahead of the rest of the
  CMS in both plans. Confirm the year with the client.
- **Live leaderboard confirmed** (2026-09-02) — standings visible while voting is
  open. And the **2026 dates are confirmed**: final event Sep 17, 2026.
- Voting is the project's **only anonymous write path**. Four things not to
  relearn the hard way:
  1. The anon key gets **no insert policy** on `votes` — writes go through a
     server route using the service role.
  2. **Never rate-limit by IP.** The whole venue is behind one NAT address.
  3. The public tally view needs **`security_invoker = false`** (deliberate
     `security definer`). Supabase's default guidance is the opposite, and
     following it makes the leaderboard return zeros all night, because the anon
     caller's RLS on `votes` hides every row.
  4. **Poll, don't websocket.** Venue wifi drops sockets and a dropped socket
     reads as a frozen leaderboard on stage. Cache the tally endpoint ~2s so the
     room's phones collapse into one query, and keep the route out of the app's
     default static prerendering.

### Buckets locations — corrected
There is **no `~/Desktop/Buckets`**. Buckets is `~/Desktop/93` (docs at
`~/Desktop/93/Documents/`, code at `~/Desktop/93/my-app/src/`). The Denver
Spotlight **mock site** is `~/Desktop/93/my-app/src/components/dnvrspotlight/`
(+ route `src/routes/dnvr-spotlight-dashboard.tsx`) — `SpotlightHome`,
`OrganizerDashboard`, `DashboardGate`, `VotingPage`, `HallOfFame`. All mock data;
the `DashboardGate` passcode is the literal string `"spotlight"` and is **not**
security. There is also **no "Buckets Media Genie" agent** on this machine
(`~/.claude/agents/` is empty) — that lookup fails, do not retry it.

---

## 5. Docs to read for full context

| Doc | What it gives you |
|---|---|
| `docs/PRD.Denver-Spotlight.v2.md` | **Vision / north-star** — the Buckets ecosystem framing, two-layer arch, phased roadmap |
| `docs/planning-bundle/project_requirements_document.md` | **Authoritative Phase-1 build spec** (scope, perf budgets, a11y, privacy) |
| `docs/planning-bundle/backend_structure_document.md` | DB schema, API endpoints, event flow |
| `docs/planning-bundle/app_flow_document.md` | User journeys per page |
| `docs/planning-bundle/tech_stack_document.md` | Stack rationale |
| `docs/planning-bundle/security_guideline_document.md` | Security/privacy requirements |
| `docs/planning-bundle/wireframes/*.html` | HTML mockups for every page (layout reference) |
| `docs/SETUP.Vercel-Supabase-Resend.md` | Go-live runbook (env, DNS, SQL) |
| `docs/PLAN.CMS-and-Media-Portal.md` | **Proposed** admin portal: auth, schema, media pipeline, phasing |
| `~/Desktop/.aidev-ledger/documents/DEV.DECI.md` | Engineering decisions + rationale (hidden folder) |

**Buckets reference (the larger ecosystem):**
- Docs: `~/Desktop/93/Documents/` (Buckets.MVP.md, Gap Analysis, Coliseum/Passport/
  Treasury/Concierto/CALS specs) and `~/Desktop/93/BUCKETS_MVP_*` reviews.
- Code: `~/Desktop/93/my-app/src/` (Passport, Treasury, Coliseum, DNA, Concierto,
  Companon implementations — many partially stubbed; treat as architectural
  reference, verify before trusting).

---

## 5b. Backend (separate folder + its own agent)

The backend lives in **`~/Desktop/DNVRSPOTLGHTSB/SPOTLGHTSB`** (canonical — this
is where the backend Claude instance ran `supabase init` and authored `HANDOFF.md`
+ `docs/NEXT_STEPS.Supabase.md`). It owns the Supabase project (migrations, RLS,
Edge Functions, Phase-2 Buckets projections) and is run by a **separate Claude
instance** — see its `AGENT_BRIEF.md` / `CLAUDE.md` / `HANDOFF.md`, and `AIDEV.md`
for the aidev tracking protocol. The **frontend ↔ backend contract** (`inquiries`
columns + `passport_entries` shape + env vars) is documented there; coordinate
schema changes across both. `0001_inquiries.sql` exists in
`app/supabase/migrations` (frontend convenience) and the backend's
`supabase/migrations` (authoritative). NOTE: the earlier `~/Desktop/DNVRSPOTLGHT/backend`
scaffold was retired (superseded by SPOTLGHTSB).

## 6. Next steps (suggested order)

1. **Round out marketing pages**: About, Events, Spotlight Connects (priority —
   current activation), Awards (info only in Phase 1), Support, Contact. Reuse
   `Header`/`Footer` and the `InquiryForm` (pass `sourcePage` + `defaultInterest`).
2. **ReactBits slots**: hero background (SplashCursor/GridScan), MagicBento on
   Get Involved, once the key/MCP is configured.
3. **Compliance pass** (bundle's fuller Phase 1): SEO/JSON-LD (Organization,
   WebSite, Event), cookie consent, Privacy Policy, data deletion/export, GTM via
   config, CI gating (Lighthouse + axe-core). Targets: Lighthouse ≥90, WCAG 2.1 AA.
3. **Go live**: user sets up Supabase + Resend + Vercel (manual, when ready) per
   the SETUP runbook; then verify end-to-end inquiry submission.
4. **Phase 2 (Buckets on)**: Concierto voting for Awards, MediaID profiles +
   nominee directory, Coliseum leaderboards/Hall of Fame, Treasury Artist Fund —
   each gated behind an `org.buckets.*` flag.

---

## 7. Conventions & gotchas

- **White-label rule:** new org = edit `config/organization.ts` only. Never
  hardcode org-specific strings/colors in components — pull from `org`.
- **Tailwind v4:** theme tokens live in `app/globals.css` `@theme`, not a JS config.
- **Server-only:** `lib/supabase.ts` uses the service-role key — never import it
  into a client component.
- **Dev without keys:** expected to log "Supabase/Resend not configured"; form
  still returns success. Don't "fix" this — it's intentional.
- **Build/run:** `npm run dev` (localhost:3000), `npm run build` to verify.

---

## 8. How this work is tracked (aidev-ledger)

Build sessions are logged with **`aidev-ledger`** (global CLI; source `~/aidev-ledger`,
data `~/.aidev-ledger`). It separates labor from AI/tool cost for transparent
invoicing, and defines a non-destructive `billingStatus`
(`active|past_due|maintenance_mode|disabled`) the site may later read for a
contractual maintenance banner. To continue tracking: `aidev start --project
"Denver Spotlight"`, `aidev log`, `aidev stop`, `aidev invoice`. See
`~/aidev-ledger/COMMANDS.md`.
