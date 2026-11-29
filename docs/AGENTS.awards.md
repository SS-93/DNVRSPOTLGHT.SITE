# AGENTS.awards.md — Denver Spotlight Awards Season Transformation

**Status:** Active coordination doc (single source of truth)
**Version:** 1.0.0 · **Created:** 2026-11-15
**Owner:** Founder (final say on Open Decisions)
**Architect / Middleware / Scribe:** the coordinating agent. Owns this doc, `lib/**`, `proxy.ts`, contracts
**Full plan:** `~/.gemini/antigravity/brain/7d9a117d-e086-439a-8422-4dc96beb82a4/implementation_plan.md`

> **How to use this doc:** Read §1–§4 once. Then work only on your assigned phase in §6.
> Every finished task ends with a **Leap Note**. Agents return it in their final message, and **only the Scribe edits this file** (this prevents parallel-edit collisions). Nothing moves to the next layer without one.

---

## 1. Operating Model

### 1.1 Agents & ownership

| Agent | Owns (may edit) | Must NOT edit |
| :--- | :--- | :--- |
| **Frontend Agent** | `app/app/**` (routes, pages, incl. `app/app/wf/**`), `components/**`, `app/globals.css`, nav entries in `config/organization.ts` | SQL, `lib/**`, `proxy.ts`, `package.json` (ask the Architect for deps) |
| **Backend Agent** | `DNVRSPOTLGHTSB/SPOTLGHTSB/supabase/**`, its docs (`CLAUDE.md`, `HANDOFF.md`) | Any frontend file |
| **Architect / Middleware / Scribe** | `lib/**`, `proxy.ts`, `next.config.ts`, `package.json`, `config/content.ts`, `app/api/**`, this doc | Feature UI (apart from wiring fixes) |

### 1.2 Leap Protocol (contract first, one feature at a time)
1. **Backend** ships the migration, RPCs and policies, and publishes the contract in its Leap Note: table, columns, RPC signatures, RLS behaviour, error codes.
2. **Middleware** builds typed server actions and loaders against that contract, then publishes their signatures.
3. **Frontend** builds UI against those actions and loaders only. No `supabase.from()` in pages or components.
4. **Architect** verifies end to end, writes a Leap Note, and opens the next feature.

If a layer finds the contract wrong, it **stops** and writes a ⛔ Blocked Leap Note. No silent workarounds.

### 1.3 Definition of Done
- [ ] `npx tsc --noEmit` → 0 errors; `npx eslint .` → 0 errors in touched files; `npm run build` passes
- [ ] No secrets in code; never print `.env.local` values
- [ ] No hardcoded org strings in components. Use `config/organization.ts` / `config/content.ts`
- [ ] RLS on every new table; no anon access to drafts, PII or tallies
- [ ] Respects `prefers-reduced-motion`
- [ ] Leap Note appended to §8

### 1.4 Next.js 16 rule
This is **Next 16.2.9**. APIs differ from older training data. Before writing framework code, read `node_modules/next/dist/docs/`. Notably: `proxy.ts` replaces `middleware.ts`, `params` are async, and caching changed.

---

## 2. Ground Truth

| Thing | Value |
| :--- | :--- |
| Frontend repo | `/Users/pks.ml/Desktop/DNVRSPOTLGHT/app`, branch **`awards-season`** (from `DevI`) |
| Backend repo | `/Users/pks.ml/Desktop/DNVRSPOTLGHTSB/SPOTLGHTSB` (canonical migrations live here) |
| Stack | Next 16.2.9, React 19.2, Tailwind v4 (CSS-first `@theme` in `app/globals.css`), motion 13, Resend 6, supabase-js 2, `@supabase/ssr`, zod |
| Supabase project | `ouhqiyosgljryivhmquv`. **Live status unverified (may be paused).** Only migration 0001 is confirmed applied |
| Fonts | Inter (ui), Baloo 2 (heading), Anton (impact), Geist Mono (nav/meta) |
| Design ethos | `docs/DESIGN_ETHOS.md`, "Cosmic Editorial Noir". **Copper/amber/gold leads for Awards**; violet `#E000FF` is secondary (Connects) |

### Reference prior art (read-only)
- **Motion protocol:** `/Users/pks.ml/Desktop/RCC`
  - `components/rcc/motion.tsx` (tokens, Reveal, RevealWords, DrawRule, Stagger, ScrollProgress, useStill)
  - `components/rcc/opening-sequence.tsx` + `lib/overture.ts` (curtain intro)
  - `app/globals.css` lines 26-28 and 133-290 (easings, grain, light sweep, button sweep)
- **Awards UI:** `/Users/pks.ml/Desktop/93/my-app/src/components/dnvrspotlight/`
  - LogoLoop (sponsor marquee), CountdownStrip, MetallicPaint, GlareHover, TradingCard, Counter, ElectricBorder, VotingPage/BallotModal flow, OrganizerDashboard tiles
- **Admin table pattern:** `/Users/pks.ml/Desktop/93/my-app/src/components/dia/shared/`
  - DIAMatrix config: columns, filters, bulk actions, stats, expandable rows
  - Port the pattern, **not** the bugs or the light styling

---

## 3. Locked Decisions

| # | Decision |
| :-- | :--- |
| L1 | **`/` becomes the Awards homepage.** The current homepage (Facade + SeasonBill) moves to `/events/spotlight-connects`. |
| L2 | **Wireframes first**: clickable grayscale routes at `/wf/**` with real fonts, `noindex`. Approved before styling or wiring. |
| L3 | **One site menu**: the full-screen hamburger overlay (`components/blocks/navigation-6.tsx` style) on every page, driven by `org.nav`. It includes an **Extras** tab that parks all other pages until they're sorted. |
| L4 | **Staff portal = "Backstage"** at `/backstage/**`. Invite-only magic-link login. **Public participant hub = "Lobby"** at `/lobby/**`: the candidate's status page and the voter's "my ballot" page. |
| L5 | **No passwords for the public.** A single verified identity (`participants`) is shared by candidates and voters. Verification happens on every nomination and ballot. |
| L6 | **Email codes via Resend AND SMS codes, both now.** Resend is email-only, so SMS goes through a provider adapter (`lib/server/sms.ts`). Twilio Verify is the default; until keys exist, a dev driver logs codes server-side. |
| L7 | **Candidates get a private status link.** It's minted on submission and emailed; only a hash is stored; it can be revoked. Lost links are re-sent by email from `/lobby`. |
| L8 | **Voting rules, award categories and season dates are all editable in Backstage.** Nothing is hardcoded. The founder loads the initial values. |
| L9 | **IP is a soft signal only** (salted HMAC hash, never raw). Hard cutoffs: verified identity + Turnstile + DB uniqueness + rate limits. |
| L10 | **Staff roles:** `owner` (everything + team), `committee` (nominations + integrity), `editor` (content, media, sponsors), `media` (upload + tag only). |
| L11 | **Sponsors:** packages are editable display content plus an application form. **No online payments.** |
| L12 | **Work samples:** links (Spotify/YouTube/IG/etc.) plus up to 3 images per nomination. |
| L13 | **Motion = RCC "ceremony over spectacle".** One hero moment per page, nothing loops forever, at most one WebGL canvas and none on ballot/status/Backstage. Curtain intro ≤ 3.5s, home only, skippable, short version for returning visitors, none under reduced motion. |

## 4. Open Decisions

| # | Question | Default until answered |
| :-- | :--- | :--- |
| D1 | Is the Supabase project active? Same project? | Assume `ouhqiyosgljryivhmquv`; write migrations, don't apply until confirmed |
| D2 | SMS provider account + budget (Twilio Verify ≈ \$0.05/check) | Dev driver logs codes; adapter ready for Twilio |
| D3 | Can people nominate others, or self only? | Self-nomination only; schema allows `nominated_by` later |
| D4 | Initial categories, rules and dates | Placeholder seed; founder edits in Backstage |
| D5 | Who gets staff logins? | First owner is invited by the founder's email |

---

## 5. Security Findings to Fix (Phase 0)

| ID | Where | Issue | Fix |
| :-- | :--- | :--- | :--- |
| S1 | `0003` `profiles_update_own` | Any user can set their own `role`/`org_id` (tenant takeover) | Block those columns for self-updates (trigger guard + WITH CHECK). Invite-only staff via `staff_invites`. Public auth signup off |
| S2 | `0004` storage policies | Any authed user can read/write all of `media-private`, cross-org | Path prefix = `org_id`; every storage policy checks `(storage.foldername(name))[1] = current_org_id()::text` + role. Per-bucket MIME/size limits |
| S3 | `0006` `ballot_tallies` | Granted to anon; leaks draft nominees | Revoke anon. Staff-only tally view + public `results_public` view (published + closed only) |
| S4 | `0006` `votes.entry_id` | Not constrained to the same ballot | Composite FK |
| S5 | `/api/inquiries`, `/api/subscribe` | No bot or flood protection; confirmation emails go to unverified addresses | Turnstile + honeypot + soft rate limit + Origin check + zod; no outbound confirmation to unverified addresses (Middleware) |
| S6 | `lib/emitEvent.ts` | Logs PII in dev | Redact (Middleware) |
| S7 | `0010` seed | Re-running resets the old Sep 17 ballot | Replace with an awards-season seed |

---

## 6. Phased Roadmap

### Phase 0: Foundations & Security
- **0.B (Backend):** fix S1–S4 and S7 in place (never applied). New `0007_audit_and_rate_limits.sql`. Audit query.
- **0.M (Middleware):**
  - `lib/server/supabase-admin.ts`, `lib/server/supabase-user.ts` (`@supabase/ssr`)
  - `lib/server/guard.ts` (Turnstile, honeypot, origin, rate limit, IP HMAC)
  - `lib/server/sms.ts` + `lib/server/verify.ts` (email + SMS code flows)
  - `lib/schemas/*`, `proxy.ts`, `next.config.ts` headers
  - Harden `/api/*`

### Phase 1: Wireframes, Menu & Site Map (Frontend). Runs in parallel with Phase 0
- **1.F1:** unified hamburger menu + Extras tab across all pages; retire `Header.tsx`/`MobileNav.tsx` usage.
- **1.F2:** `/wf` index + every public wireframe W1–W15 and Backstage B1–B10 (see §7), clickable and linked.
- **1.F3:** move the current homepage into `/events/spotlight-connects` (real route, not a wireframe), keeping existing Connects content.

### Phase 2: Nomination Pipeline (all layers). First full feature
- **2.B:** `0008_awards_core.sql`
  - Tables: `seasons` (phase windows + `rules jsonb`), `award_categories`, `participants`, `verification_codes`, `nominee_profiles`, `nominations`, `nomination_categories`, `status_tokens`
  - RPCs: `submit_nomination`, `transition_nomination`, `mint_status_token`, `resolve_status_token`
- **2.M:** server actions `startVerification`, `confirmCode`, `submitNomination`, `getStatusByToken`, `resendStatusLink`, `reviewNomination`. Resend templates.
- **2.F:** W3–W6 + B3 built for real.

### Phase 3: Backstage Core
- `0009_cms_media_sponsors.sql`: `content_slots`, media tags + approval, `sponsor_packages`, `sponsors`, inquiries CMS columns
- `getContent(slot, fallback)`; uploads; B1, B2, B4, B6–B10
- Sponsor LogoLoop (2 rows)

### Phase 4: Public Voting with Integrity
- `0010_voting_awards.sql`: unique (season, category, participant), signals, invalidation, integrity views, `cast_ballot`
- Guard chain; W7–W9 + B5; 10k-request load test

### Phase 5: Results, Hall of Fame, Gallery, Legal, Performance pass

---

## 7. Page Inventory (wireframe targets)

**Public**

| # | Page | Final route |
| :-- | :--- | :--- |
| W1 | Awards Home | `/` |
| W2 | Awards Hub (story, timeline, rules, committee) | `/awards` |
| W3 | Categories index + detail | `/awards/categories`, `/awards/categories/[slug]` |
| W4 | Nominate flow (verify → profile → categories → samples → review → submitted) | `/awards/nominate` |
| W5 | Candidate status (Lobby) | `/lobby/status/[token]` |
| W6 | Recover my link (Lobby) | `/lobby` |
| W7 | Nominees directory + profile | `/awards/nominees`, `/awards/nominees/[slug]` |
| W8 | Ballot (verify email + SMS → category stepper → review → submit) | `/awards/vote` |
| W9 | Vote confirmation | `/awards/vote/done` |
| W10 | Results / Hall of Fame | `/awards/results` |
| W11 | Sponsors (packages, logos, apply) | `/get-involved/sponsors` |
| W12 | Spotlight Connects (old homepage) | `/events/spotlight-connects` |
| W13 | Gallery | `/gallery` |
| W14 | About, Contact, Get Involved + tracks, Artist Fund, FAQ | existing routes |
| W15 | Voting rules, Privacy | `/legal/voting-rules`, `/legal/privacy` |

**Backstage**

| # | Page | Route |
| :-- | :--- | :--- |
| B1 | Sign in | `/backstage/login` |
| B2 | Overview (stat tiles, phase switcher) | `/backstage` |
| B3 | Nomination queue + detail | `/backstage/nominations` |
| B4 | Season, categories & voting rules | `/backstage/season` |
| B5 | Vote integrity | `/backstage/integrity` |
| B6 | Inbox | `/backstage/inbox` |
| B7 | Content editor | `/backstage/content` |
| B8 | Media library | `/backstage/media` |
| B9 | Sponsors & packages | `/backstage/sponsors` |
| B10 | Team & audit | `/backstage/team`, `/backstage/audit` |

---

## 8. Leap Notes Log

### Template
```
### LEAP-### | YYYY-MM-DD | <Agent> | <Task IDs>
- Status: ✅ Done | ⚠️ Partial | ⛔ Blocked | 🔒 Security review needed
- Changed: <files>
- Contract published: <RPC/action/loader names, params, return shape, RLS/errors>
- Verified by: <tsc / build / SQL test / manual + evidence>
- Known gaps: <…>
- Handoff → <Agent>: <exactly what they need>
```

### Entries

### LEAP-001 | 2026-11-15 | Architect | INIT
- Status: ✅ Done
- Changed: created this doc; branch `awards-season`; added deps `@supabase/ssr`, `zod`
- Contract published: operating model, locked decisions L1–L13, security findings S1–S7, page inventory
- Verified by: research across DIA, 93 Denver Spotlight prototype, RCC and buckets-mobile; audit of both repos
- Known gaps: D1–D5 open
- Handoff → **Frontend Agent**: start Phase 1. → **Backend Agent**: start Phase 0.B. → **Middleware**: Phase 0.M (Architect)

### LEAP-002 | 2026-11-15 | Middleware (Architect) | 0.M
- Status: ✅ Done (DB-dependent paths need 0007/0008 applied before they leave dev-fallback mode)
- Changed:
  - NEW `lib/server/`: `env.ts`, `crypto.ts`, `request.ts`, `supabase-admin.ts`, `supabase-user.ts`, `org.ts`, `turnstile.ts`, `rate-limit.ts`, `guard.ts`, `sms.ts`, `mailer.ts`, `email-templates.ts`, `verified-session.ts`, `verify.ts`, `auth.ts`
  - NEW `lib/schemas/inquiry.ts`, `lib/schemas/verification.ts`; NEW `lib/actions/verification.ts`; NEW `lib/client/useTurnstile.ts`; NEW `proxy.ts`
  - MODIFIED: `lib/supabase.ts` (now a re-export), `lib/inquiry.ts` (zod), `lib/email.ts` (team-only, S5), `lib/emitEvent.ts` (PII redacted, S6), `app/api/inquiries/route.ts` + `app/api/subscribe/route.ts` (guarded), `next.config.ts` (security headers, Supabase images, `/lobby` no-referrer + no-store), `.env.example`
- Contract published:
  - **Verification Server Actions** (`lib/actions/verification.ts`, shared by nominate, vote and lobby):
    - `startVerificationAction({ channel: 'email'|'sms', purpose: 'nominate'|'vote'|'lobby', target, turnstileToken?, company_website? })` → `{ ok: true, masked } | { ok: false, error }`
    - `confirmVerificationAction({ channel, purpose, target, code })` → `{ ok: true, verified: { email, sms } } | { ok: false, error }`
    - `getVerificationStatusAction(purpose)` → `{ email: masked|null, sms: masked|null }`
    - `resetVerificationAction()`
    - Errors are user-facing strings.
  - **Verified session:** encrypted httpOnly cookie `ds_verified` (AES-256-GCM, 30 min). Each channel proof is bound to a purpose. Server code reads it via `getProof(channel, purpose)`.
  - **Guard:** `guardSubmission({ action, turnstileToken, honeypot, ipLimits, subjectLimits, checkOriginForHost })`.
    - Honeypot field name: `company_website`. A filled honeypot gets a silent fake success.
    - Limits are in `LIMITS` (rate-limit.ts). IP limits are deliberately generous (L9).
  - **Staff auth:** `getStaff()`, `requireStaff(area)` (pages; redirects), `assertStaff(area)` (actions; throws). The role → area matrix is in `BACKSTAGE_ACCESS`.
  - **Client:** `useTurnstile(action)` → `{ ref, token, reset, error, enabled }`. Render `<div ref={ts.ref} />`, send `turnstileToken: ts.token`, then call `ts.reset()` after each submit.
  - **DB expectations (Backend must match):**
    - `verification_codes(org_id, channel, target_hash, purpose, code_hash NOT NULL, expires_at, attempts, max_attempts, consumed_at, ip_hash, created_at)`. The app stores the literal `code_hash = 'provider-managed'` when Twilio Verify owns the code.
    - `hit_rate_limit(p_key text, p_window_seconds int, p_max int) → boolean`
    - `organizations.slug`
    - `profiles(id, org_id, role, display_name)`
  - **Hashing:** HMAC-SHA256 keyed by `SPOTLIGHT_HASH_SECRET` with a purpose prefix (`ip:`, `email:`, `phone:`, `code:`, `status-token:`). Email is normalized first (lower-case; Gmail dots and `+tags` stripped); phone is normalized to E.164 (US default).
- Verified by: `npx tsc --noEmit` exit 0; `npx eslint lib proxy.ts next.config.ts app/api` exit 0
- Known gaps:
  - Turnstile and SMS **fail closed in production** until `TURNSTILE_SECRET_KEY` and Twilio keys are set (by design).
  - The existing `InquiryForm` / `SubscribeForm` don't yet render the Turnstile widget or the honeypot (Frontend task below).
  - The rate limiter uses an in-memory fallback until `0007` is applied. The verify flow uses a dev in-memory code store when Supabase is unconfigured; it refuses in production.
  - Not yet built: participant upsert, `submitNomination`, the status-token actions (Phase 2.M, waiting on the Backend contract for 0008).
- Handoff → **Frontend Agent** (after wireframes):
  - Add `useTurnstile('inquiry'|'subscribe')` and a visually hidden `company_website` input to `components/forms/InquiryForm.tsx` and `SubscribeForm.tsx`.
  - Post `turnstileToken` and `company_website` with the body.
- Handoff → **Backend Agent**: keep the DB expectations above exact in 0007/0008.

### LEAP-003 | 2026-11-17 | Frontend | 1.F1, 1.F2
- Status: ⚠️ Partial (all pages built; **pending founder review/approval**, the Phase-1 gate in L2/Q2; build verification blocked, see Known gaps)
- Changed:
  - NEW `app/wf/`: `_nav.ts` (route registry + `matchWfRoute()`), `_data.ts` (placeholder shapes only, not a contract), `_util.ts`, `layout.tsx`, `(site)/layout.tsx`, `backstage/layout.tsx`
  - NEW all 25 page-inventory routes from §7: public `(site)/{home,awards,awards/categories,awards/categories/[slug],awards/nominate,awards/nominees,awards/nominees/[slug],awards/vote,awards/vote/done,awards/results,get-involved,get-involved/sponsors,events/spotlight-connects,gallery,about,contact,artist-fund,faq,press,legal/voting-rules,legal/privacy,lobby,lobby/status/[token]}` + the `/wf` index itself (`(site)/page.tsx`); backstage `{login,page,nominations,nominations/[id],season,integrity,inbox,content,media,sponsors,team,audit}`
  - NEW `components/wireframe/` (`WfBox`, `WfButton`, `WfField`, `WfImage`, `WfNote`, `WfSlot`, `WfTable`, `WfText`, `WfTopBar`, `index.ts`) — shared grayscale primitives so every wireframe page reads as one system
  - NEW `components/site/SiteMenu.tsx` — the unified full-screen hamburger menu (L3), refactored out of `navigation-6.tsx`, driven by `org.nav` (or an injected tree, e.g. `wfNav`) instead of a hardcoded demo array
  - NEW `app/extras/page.tsx` — parks not-yet-sorted real pages, mirroring the wireframe nav's Extras tab
  - DELETED `components/site/Header.tsx`, `components/site/MobileNav.tsx`, `components/blocks/navigation-6.tsx` — fully superseded by `SiteMenu`
  - MODIFIED `app/page.tsx` to render `SiteMenu`; all real pages under `app/about`, `app/artist-fund`, `app/contact`, `app/events/**`, `app/get-involved/**` updated for the new menu
- Contract published:
  - `wfRoutes: WfRoute[]` (`app/wf/_nav.ts`) — `{ id, name, pattern, href, final, purpose, area }` per page; `pattern` may contain `[param]`, `final` is the real route it stands in for. `matchWfRoute(pathname)` resolves a wireframe path to its registry entry for the "WIREFRAME · <page> · W#" top bar.
  - `wfNav: NavItem[]` — same shape as `org.nav`, mirrors it 1:1 plus an Extras group, fed to `SiteMenu` on `/wf/**`.
  - `SiteMenuProps` (`items?`, `marquee?`, `variant: "brand" | "wireframe"`, `homeHref?`, `footerNote?`) — this is now the only nav component; nothing else should import `Header` or `MobileNav`.
  - `app/wf/_data.ts` exports (`season`, `categories`, `nominees`, `sponsorTiers`) are explicitly **not** a contract — shapes only hint at loaders Middleware will publish later (`getSeason`, `listCategories`, `listFinalists`, …).
- Verified by:
  - `npx tsc --noEmit` → 0 errors
  - `npx eslint .` → 0 errors (1 pre-existing, unrelated warning in `components/react-bits/glitch-text.tsx`)
  - Manual cross-check of every row in §7's Page Inventory against the file tree — all 25 public + backstage routes have a corresponding `page.tsx`, none are stub-length (65–382 lines each)
  - `npm run build` **not yet verified** — `node_modules/.bin/next` is missing even though `node_modules/` has content; looks like an interrupted/partial install, not a frontend code defect. Founder is mid-reinstall as of this note.
- Known gaps:
  - **L1 only half-applied**: `/` still renders `Facade` + `SeasonBill` (the Connects homepage), not the Awards home. `/events/spotlight-connects` now duplicates the same content correctly, but `/` hasn't swapped yet — intentionally deferred (see comment in `app/page.tsx`) until wireframes are approved.
  - No styling/motion pass — Phase 1 is grayscale by design (L2/L13); `CurtainIntro` and the copper motion system are scoped to the Phase 1 **styling** pass, after approval, not this wireframe pass.
  - D4 (categories, season dates) still placeholder — `app/wf/_data.ts` has a dummy "Denver Spotlight Awards 2027" season.
  - All of the above is **uncommitted** on `awards-season`.
  - Found in passing, unrelated to this task: `public/videos/spotlight-connects-headliners.mp4` has been offloaded to iCloud and replaced locally with a `.icloud` stub — will fail to serve/build-copy until it's downloaded back to disk.
- Handoff → **Founder**: walk `/wf` end to end (checklist below) and approve, per the L2/Q2 gate — nothing in Phase 1 styling or Phase 2 wiring should start before that.
- Handoff → **Architect**: once approved — (a) resolve the `next` binary / reinstall and get a clean `npm run build` logged here, (b) complete L1 by swapping `/` to the Awards home and retiring the duplicate Facade/SeasonBill render, (c) restore or re-link the offloaded hero video asset.

### LEAP-004 | 2026-11-17 | Frontend (relaunched) + Architect review | 1.F1, 1.F2 finish
- Status: ✅ Done. **Founder approved the wireframes on 2026-11-17** ("I like the wireframes"). The L1 `/` swap is unblocked.
- Resolves the LEAP-003 gaps: clean `npm ci` (iCloud had evicted the native binaries), video restored, `npm run build` passes.
- Changed (Architect review):
  - NEW `components/site/WebGLBoundary.tsx`, wrapping ChromaWaves, ParticleImage and SynapticShift. Without WebGL, every page crashed to "This page couldn't load".
  - `org.nav` Extras now lists every incoming page, pointing at the `/wf` preview until the real route ships. The `/extras` page splits live pages from previews. The footer skips `/wf` links.
- Changed (Frontend):
  - NEW `WfSetting` (B4 setting marker).
  - SiteMenu hydration fix (mounted-gated reduced motion).
  - `_data.ts` `season` + `rules` is now the single source. No hardcoded dates or counts remain in `/wf` copy (L8).
  - `_nav.ts` builds Extras and Backstage from `wfRoutes`, so no route can be orphaned.
  - Fixes across W1–W15 and B2–B9:
    - 0008 status sets
    - W4 uses `nominee-uploads` and says "will be reviewed"
    - W8 is a one-category-per-screen stepper
    - B5 shows clusters plus void-with-reason
    - B4, B8 and B9 have editors
    - unknown slugs return 404
    - a11y: fieldset/legend, labels, heading order
- Verified by: tsc 0; eslint 0 on touched files; build 0; dead-link crawl 0 non-200 (37 sample URLs, 195 + 97 hrefs).
- Known gaps:
  - W13 has no category filter.
  - WfModal has no focus trap.
  - **Migration number clash:** Phase 4 names `0010_voting_awards.sql`, but `0010_seed_denver_spotlight.sql` already exists. Renumber when Phase 4 starts.
  - B4 shows keys missing from 0008 `seasons.rules`: venue, max_links, max_image_mb, self_nomination_only, voter_eligibility.
- Open founder questions:
  1. Self-vote (wireframe default: allowed)
  2. Edit / withdraw / needs-info replies through the status link (needs a token→participant RPC)
  3. Vote receipt type
  4. Curtain intro vs. logo banner as the W1 hero moment
  5. Where ceremony tickets live
  6. Voter eligibility text
  7. Committee conflict-of-interest
  8. B3 "flag" as a staff note
  9. Gallery licence
  10. Extras listing everything
- Handoff → **Architect**: gate `/wf` in production; Backstage sign-on (next plan).
