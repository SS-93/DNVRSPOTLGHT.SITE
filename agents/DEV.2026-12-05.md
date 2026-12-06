# Dev Tasks — 2026-12-05 (client feedback triage)

> Source: client email, Denver Spotlight Team, 2026-12-05. Six items + a
> scheduling ask. Each task below is scoped to hand to one agent/role. Investigated
> against the current codebase first — root causes noted where found, so no
> agent should need to re-diagnose from scratch.

---

## Task 1 — Brand color pass (orange/yellow → purple)

**Role: Frontend / Design agent**

Client: *"Please avoid using orange or yellow. We'd prefer to stick with our
brand colors or similar purple tones. Our primary purple hex code is #D50AE7."*

**Findings:**
- Single source of truth for brand color is `app/globals.css` `:root` block
  (`--ds-primary`, `--ds-hero-gradient`, etc.), mirrored (not read) by
  `config/organization.ts` `theme`. Current primary is `#E000FF` — close to but
  **not** the client's `#D50AE7`. Update both (globals.css is authoritative;
  keep organization.ts in sync per its own doc comment).
- `docs/DESIGN_ETHOS.md` codifies a second accent family — "Luminescent Copper
  & Amber" (`#fb923c` / `#ea580c` / `#fde047`) — explicitly for "Spotlight
  Awards accents, VIP/curator tags, time & venue gradients." This is the
  orange/yellow the client is objecting to. It is **used** (not just
  documented) in: `app/awards/suggest/page.tsx`, `SuggestForm.tsx`,
  `app/vote/VoteFlow.tsx`, `app/awards/status/page.tsx` + `[token]/page.tsx`,
  `app/backstage/(staff)/page.tsx`, `app/wf/(site)/awards/nominees/[slug]/page.tsx`,
  `components/home/ArrivalIntro.tsx` (the "copper chrome rings" intro),
  `components/home/AwardsHero.tsx`, `components/home/NextShowCard.tsx`,
  `app/awards/nominate/NominateForm.tsx` + `page.tsx`,
  `components/site/SiteMenu.tsx`,
  `app/backstage/(staff)/nominations/NominationReview.tsx`,
  `components/home/SeasonBill.tsx`, `components/home/Facade.tsx`,
  `components/awards/Hero3DCard.tsx`, `app/awards/status/StatusLookupForm.tsx`,
  `components/awards/DenverSpotlightReceipt.tsx`, `lib/server/email-templates.ts`
  (the `#fb923c` divider bar in staff/invite emails), `lib/email.ts` (same bar
  in inquiry-notification emails).

**Scope:**
1. Set `--ds-primary` to `#D50AE7` in `app/globals.css`, update
   `--ds-hero-gradient` to a two/three-stop purple ramp around it, mirror in
   `config/organization.ts` theme block.
2. Remove the Copper/Amber accent family from `docs/DESIGN_ETHOS.md` (rewrite
   §2/§3 chromatic-accent rows) and replace every hardcoded orange/amber/yellow
   hex or Tailwind class in the files above with a purple-family token
   (`--ds-primary`, the existing `#a855f7` mid-violet, or `#d8b4fe` soft lilac —
   already in use elsewhere, see `components/home/SeasonBill.tsx`'s hover glow).
3. Re-color the two transactional-email templates (`lib/server/email-templates.ts`,
   `lib/email.ts`) — the `#fb923c` top border becomes purple.
4. Grep clean when done: `grep -rniE "fb923c|ea580c|fde047|amber-|orange-|text-yellow|bg-yellow" --include=*.tsx --include=*.ts --include=*.css .` (excluding node_modules) should return nothing outside of things that are *not* brand color (none currently found).

**Acceptance:** no orange/amber/yellow pixels in hero, awards flow, backstage,
or transactional emails. `npm run build` green. Visual check against the
original `#E000FF` screens to confirm nothing reads as "off-brand purple" by
accident (e.g. check contrast of `#D50AE7` against `#000` body text — should
be fine, but check focus-ring visibility specifically since
`:focus-visible { outline: 2px solid var(--ds-primary) }`).

---

## Task 2 — Hero/"Scrabble snake" design alternative

**Role: Frontend / Design agent (pairs with Task 1, same person can do both)**

Client: *"We are not a fan of the Scrabble snake design and would like to
explore an alternative."*

**Findings:** no literal "snake" component exists. The most likely referent is
the homepage hero treatment in `components/home/Facade.tsx`, which uses
`components/react-bits/3d-letter-swap.tsx` (`ThreeDLetterSwap`) — individual
character tiles that flip/swap, which at a glance reads like floating Scrabble
tiles, possibly combined with `components/home/ArrivalIntro.tsx`'s orbiting
chrome-ring intro (being removed anyway per Task 1's color note) or
`components/awards/Hero3DCard.tsx`'s glare/tilt cards. **Do not guess blind** —
confirm with the client (or a screen-recording review) which exact element
they mean before redesigning, since "Scrabble snake" could describe letter
tiles, a diagonal/zigzag layout, or the tile-glare effect specifically.

**Scope:**
1. Screenshot/record the current homepage hero + ArrivalIntro + Hero3DCard,
   send to client (or review together on the call from Task 7) and get them to
   point at the specific element.
2. Once confirmed, propose 1–2 alternative directions consistent with
   `docs/DESIGN_ETHOS.md`'s "Cosmic Editorial Noir" language (which itself may
   need a light revision once Task 1's color pass lands) — e.g., a plain
   staggered-fade headline instead of per-letter tiles, keeping the particle
   hero from `components/home/Hero.tsx` / `particle-image.tsx` as the signature
   moment instead.
3. Implement the agreed direction behind the same component boundary
   (`Facade.tsx`) so routes don't change.

**Acceptance:** client sign-off on the direction *before* implementation
(this is a subjective design call, not a bug — don't build twice).

---

## Task 3 — Backstage access (no invite emails, can't log in)

**Role: Backend / Auth agent**

Client: *"We have not been receiving emails regarding backstage access, and
we have also been unable to log in."*

**Findings (likely root cause, with a recent partial fix already shipped):**
- Backstage login requires a Supabase Auth user **and** a `profiles` row with
  a `role` + `org_id` (`lib/server/staff.ts: staffRoleOf`). Self-signup
  (`/backstage/signup` → `signUpAction` in `lib/actions/staff-auth.ts`) creates
  the auth user but grants **no role** unless a matching `staff_invites` row
  already exists. If the client signed up before anyone sent them an invite,
  they'd get a valid-looking account that then fails login with *"This
  account doesn't have Backstage access. Ask an owner for an invite."* — which
  reads to a non-technical user as "I can't log in."
- Invite emails are sent by `inviteStaffAction` (`lib/actions/team.ts`) via
  `lib/server/mailer.ts` → Resend, using `CONTACT_FROM_EMAIL`. If that email
  didn't send, `inviteStaffAction` still returns success with the raw invite
  link shown to the **inviting owner** only — the client, as the invitee,
  would never see it and would have no way to know an invite was even created.
- Commit `1649c93` (2026-11-30, 5 days ago) fixed `getSupabaseAdmin()` being
  **permanently cached as `null`** after any transient env-read failure at
  cold start — before that fix, *any* admin-dependent flow (invite creation,
  signup, nomination submission) could silently 503 for the rest of that
  warm instance's life. This could plausibly explain the client's experience
  if they tried around late November. Commit `c6fae5e` (same day) added
  Supabase URL/key fallbacks. Both are already live — **but the client's
  report today (Dec 5) suggests either they haven't retried since, or there's
  a second, still-open issue.**

**Scope (in order):**
1. Check Supabase `auth.users` + `profiles` + `staff_invites` for the client's
   actual email(s) — confirm whether (a) no invite was ever created, (b) an
   invite exists but is `expired`/unaccepted, or (c) they have an auth account
   with no role (the self-signup-before-invite case).
2. Check Resend dashboard delivery logs for any `staff_invites` emails to that
   address — bounced, spam-flagged, or never sent (e.g. `CONTACT_FROM_EMAIL`
   domain not fully DNS-verified in Resend would cause silent failures here
   too, same as Task 4).
3. Fix forward: if no invite exists, have an owner send one now via
   `/backstage/team`; if their account exists with no role, either accept
   their existing account by granting role directly (`profiles.role`/`org_id`)
   or revoke + re-invite cleanly. Confirm end-to-end by testing login as the
   client would.
4. Consider a small resilience fix while in this code: `inviteStaffAction`
   should surface a resend/retry path to the **owner** when email delivery
   fails, and perhaps the invite list page should show per-invite delivery
   status, so this doesn't rely on checking Resend logs by hand next time.

**Acceptance:** client successfully logs into `/backstage` with their own
credentials, with the correct role.

---

## Task 4 — Form submissions not reaching the team inbox

**Role: Backend / Email agent**

Client: *"Form submissions are still not being delivered to our email. Please
ensure all form notifications are sent to dnvrspotlight@gmail.com."*

**Findings — this is two different systems, and one of them has a real gap:**
- `config/organization.ts` already has `teamInbox: "dnvrspotlight@gmail.com"`
  and `publicEmail` set to the same — so the address itself is already
  correct in code. The open question is delivery, and it's not symmetric
  across the two mailers in this codebase:
  - **`/get-involved` inquiry forms** (`lib/email.ts`) — these **do** notify
    the team: `to: teamInbox` where `teamInbox = process.env.CONTACT_FORWARD_TO
    || org.teamInbox`. If `CONTACT_FORWARD_TO` is set in Vercel to something
    other than `dnvrspotlight@gmail.com`, it silently overrides the config
    default — **check the Vercel env var value directly** (`vercel env ls`
    shows it's set as a Secret on both Preview and Production; its actual
    value needs eyes-on verification against what the client wants).
  - **Awards flow forms** — nominations (`lib/actions/nominations.ts`),
    category suggestions (`lib/actions/categories.ts`), ballots
    (`lib/actions/ballot.ts`) — all send through the generic
    `lib/server/mailer.ts` (`sendEmail`), but grep shows **every call site
    only emails the submitter** (verification codes via `lib/server/verify.ts`,
    receipts via `lib/actions/receipt.ts` and `ballot.ts`). **`env.contactForwardTo`
    is defined in `lib/server/env.ts` but is never read anywhere** —
    there is currently **no team notification at all** for nominations,
    suggestions, or votes. This is almost certainly the bulk of what the
    client means by "form submissions not being delivered" — new nominees and
    category suggestions arrive in Supabase and are visible in
    `/backstage/nominations`, but nobody is told by email that they exist.
  - Also note: commit `1649c93` (2026-11-30) fixed a production bug where
    public nominations were failing a DB constraint outright — so some
    nominations submitted before that date never made it to the database at
    all, independent of email.
- All email is sent via Resend; if `denverspotlight.org` isn't fully DNS
  verified in the Resend dashboard, sends fail (logged, not thrown, so the
  submitter's UI still shows success) for both systems — verify this first,
  it's the cheapest thing to rule out and would explain both this task and
  Task 3.

**Scope:**
1. Verify Resend domain status and confirm `CONTACT_FORWARD_TO`'s actual
   value in Vercel matches `dnvrspotlight@gmail.com` for both Preview and
   Production (or remove the env var and let it fall back to `org.teamInbox`,
   which is already correct — one fewer place for this to drift).
2. Add a team-notification email to the awards flow: on
   `submitPublicNominationAction`, `submitCategorySuggestionAction`, and
   (if wanted) each ballot cast, send a short `sendEmail({ to: org.teamInbox, ... })`
   alongside the existing submitter-facing emails. Reuse the `shell()`-style
   HTML template pattern already in `lib/email.ts` / `lib/server/email-templates.ts`
   rather than inventing a new one.
3. Retro-check: ask backend (SPOTLGHTSB) whether any nominations/suggestions
   are sitting in Supabase from before the Nov 30 fix that the client should
   know about even though they were never emailed.

**Acceptance:** submit one of each form type (get-involved inquiry, awards
nomination, category suggestion) end-to-end in production and confirm an
email lands in `dnvrspotlight@gmail.com` for every one.

---

## Task 5 — Extras menu reorganization

**Role: Frontend / IA (information architecture) agent**

Client: *"The Extras tab feels overcrowded with too many options. We'd like
to break these out into more organized sections."*

**Findings:** `config/organization.ts` `nav` → `Extras` currently holds **19**
children in one flat dropdown (`components/site/SiteMenu.tsx` renders it),
explicitly documented in the surrounding code comment as a temporary
"holding pen" for pages not yet sorted into the real IA. The client is
reacting to something that was always meant to be temporary — this is
overdue cleanup, not new scope. Current flat list: Spotlight Connects,
Artist Fund, Awards Home, Award Categories, Choose Your Path, Submit a
Category, Nominate, Submit to Perform, Nominees, Vote, Results, Check My
Nomination, Sponsor Packages, Gallery, Press, FAQ, Voting Rules, Privacy,
Backstage (Staff), All Wireframes.

**Scope:**
1. Most of these already have real (non-`/wf`) routes now — see Task 4's file
   list (`app/awards/nominate`, `/suggest`, `/status`, `app/vote`) — so the
   first pass is just **routing fixes**, not design: point each item at its
   real route instead of its `/wf` wireframe stand-in, and drop the ones that
   genuinely have no real route yet rather than showing a client a wireframe.
2. Regroup into the existing two-level nav pattern (`NavItem.children`,
   already used for Events/Get Involved) instead of one flat Extras list:
   - **Events → Denver Spotlight Awards** (already a child) gains its own
     sub-list: Categories, Nominate, Nominees, Vote, Results, Check My
     Nomination, Voting Rules, Suggest a Category.
   - **Get Involved** (already a child-bearing item) absorbs: Submit to
     Perform, Sponsor Packages (dedupe against the existing Sponsors/Vendors/
     Volunteers/Paparazzi/Performers children already there).
   - A small **Resources** (or fold into Footer only, client's call) group
     for: Gallery, Press, FAQ, Privacy.
   - **Artist Fund**: top-level or under Get Involved — it's donation/support,
     arguably deserves its own nav slot given it's a named client priority
     elsewhere in the docs.
   - **Backstage (Staff)** and **All Wireframes**: remove from the public
     nav entirely. Staff don't need a public menu entry to find
     `/backstage` (bookmark it), and `/wf` is an internal review tool, not
     client-facing content — having both in the public menu is itself likely
     part of why Extras feels "overcrowded" and unprofessional to a client.
3. Delete the `Extras` nav entry once empty.

**Acceptance:** no top-level or sub-menu item titled "Extras"; every nav item
goes to a real page; menu depth stays at two levels (parent + children) per
the existing `NavItem` type, no behavior change needed in `SiteMenu.tsx`
itself — this is a config-only change plus route verification.

---

## Task 6 — Project coordination / client meeting

**Role: PM / client-facing (you, not a code agent)**

Client wants an in-person walkthrough of the submission forms given them
being broken and the approaching deadline, or an ASAP reschedule of the call.

- Don't message back any availability without checking the user's actual
  calendar — this is a scheduling action for you to confirm with the user
  directly, not something to infer.
- Substantively, the walkthrough will be far more useful *after* Task 3 and
  Task 4 land (no point walking a client through forms that are still
  silently dropping submissions) — worth sequencing the reply so the meeting
  ask and the "it's fixed" update travel together if the timeline allows.
- Flag back to the client: ask them to confirm the exact email address(es)
  they tried to log into Backstage with, so Task 3 doesn't have to guess.

---

## Suggested agent assignment

| Agent | Tasks |
|---|---|
| Frontend/Design | 1, 2 |
| Backend/Auth | 3 |
| Backend/Email | 4 |
| Frontend/IA | 5 |
| PM (human) | 6 |

Tasks 3 and 4 both touch Resend/Supabase env config and should probably be
done by the same session back-to-back — they share a root-cause check (Resend
domain verification, admin-client health) even though the fixes land in
different files.
