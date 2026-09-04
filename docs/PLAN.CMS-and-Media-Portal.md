# Plan — Content & Media Management Portal

> Status: **proposal, not yet built.** Written 2026-09-02 after exploring the
> codebase, the client brief (`Assets/.../Denver Spotlight Website.docx`), and
> the Buckets prior art. Confirm the structure below before scaffolding.

---

## 1. What the client actually needs

The brief describes a site whose content changes constantly: a four-date summer
series, rotating headliners, sponsor logos, vendor slots, an awards cycle. Today
all of that would be hardcoded in components. **The client cannot edit any of
it.** The portal is the difference between a brochure we maintain and a product
they own.

Scope, in the client's own vocabulary:

| They want to manage | Concretely |
|---|---|
| **Events** | Two series — *Denver Spotlight Awards* (annual) and *Spotlight Connects* (monthly/4-part summer series). Dates, venue, time, status, RSVP toggle. |
| **Media** | Headliner promo videos (the 4 `.MOV`/`.MP4` files already in `Assets/`, 5–11 MB each), event photo galleries, sponsor logos, artist headshots. |
| **Page copy** | Home / About / Events / Get Involved / Artist Fund / Contact / FAQ text, currently in the docx. |
| **Opportunities** | The six involvement tracks: sponsor, vendor, volunteer, paparazzi, performer, artist-fund. Each has copy, a CTA label, and a form. |
| **Submissions** | Read, triage, and export what comes in through those forms (extends the existing `inquiries` table). |
| **Performers & voting** | Per-event lineup (photo, bio, sample-content links) + a crowd ballot for favorite performer, with a **live leaderboard**. **Needed at the Sep 17, 2026 event.** |
| **Artist Fund** | A QR image and a Cash App link — content, not payments. |

---

## 2. Architectural stance

Three rules, all inherited from the existing codebase — the portal must not
break them.

1. **White-label first.** Every content row carries `org_id`. `config/organization.ts`
   stays the source of truth for *brand and structure*; the database becomes the
   source of truth for *content*. A second deployment gets a new config file and
   a new `org_id`, nothing else.
2. **Everything flows through the `emitEvent` seam** (`lib/emitEvent.ts`). Content
   publishes, RSVPs, and uploads become event types alongside `inquiry`. When
   `org.buckets.passport` flips on, the same calls also append to
   `passport_entries` — no caller changes. This is what keeps the Buckets on-ramp
   real rather than aspirational.
3. **Server-only privilege.** `lib/supabase.ts` (service role) never reaches a
   client component. The portal gets a *separate* per-request client bound to the
   logged-in user's JWT so RLS actually applies.

### Prior art worth stealing

`~/Desktop/93/my-app/src/components/dnvrspotlight/` holds a Denver Spotlight
**mock** organizer dashboard built for Buckets: `OrganizerDashboard.tsx` (tiles,
counters, sponsor tiers, XLSX export), `DashboardGate.tsx` (a hardcoded
`"spotlight"` passcode), plus `VotingPage`, `HallOfFame`, `NomineeCard`. It is
demo data end-to-end and the gate is not security — but the **layout and the
stat-tile language are already client-approved**, so the admin UI should look
like it. Port the visual system; replace the gate with real auth.

---

## 3. Auth model

Supabase Auth, email magic link (no passwords to support, no password reset UX
to build). Three roles on a `profiles` table:

- `owner` — full access, manages users
- `editor` — content + media, cannot manage users
- `media` — uploads to the media library only (this is the "paparazzi" track:
  photographers get a login instead of emailing files)

Route protection lives in **`proxy.ts`** — Next.js 16 replaced `middleware.ts`,
so read `node_modules/next/dist/docs/` before writing it. Admin routes sit in an
`app/(admin)/admin/…` route group with its own layout, entirely separate from the
public `(site)` group.

---

## 4. Data model (first cut)

```
organizations      id, slug, name, config_overrides jsonb
profiles           id → auth.users, org_id, role, display_name
event_series       id, org_id, slug, name, kind (awards|connects), description
events             id, org_id, series_id, title, starts_at, ends_at,
                   venue_name, venue_address, status (draft|published|past),
                   rsvp_enabled, hero_media_id, body
media_assets       id, org_id, storage_path, kind (image|video), mime, bytes,
                   width, height, duration_s, alt_text, caption, credit,
                   tags text[], uploaded_by, created_at
event_media        event_id, media_id, sort_order        -- galleries
pages              id, org_id, slug, title, seo jsonb, status
page_sections      id, page_id, kind, sort_order, content jsonb, media_id
opportunities      id, org_id, form_type, headline, body, cta_label, enabled
faqs               id, org_id, question, answer, sort_order
sponsors           id, org_id, name, tier, logo_media_id, url, active
inquiries          (exists — add org_id, assigned_to, notes, updated_at)
rsvps              id, org_id, event_id, name, email, party_size, created_at
performers         id, org_id, event_id, name, discipline, bio, photo_media_id,
                   links jsonb, sort_order, status
ballots            id, org_id, event_id, title, opens_at, closes_at, status,
                   access_code
ballot_entries     id, ballot_id, performer_id, sort_order
votes              id, ballot_id, entry_id, voter_token, ip_hash, created_at
```

`page_sections.content jsonb` is deliberate: it lets the client reorder and
retype homepage blocks without a migration per content tweak.

**RLS**: every table `where org_id = (select org_id from profiles where id = auth.uid())`.
Public reads go through the server with the service role and an explicit
`status = 'published'` filter — the anon key never sees drafts.

---

## 5. Media pipeline

The part that has to be right, because it is the feature the client will judge.

1. Browser asks `POST /api/admin/media/sign` for a **signed upload URL** (server
   validates role, mime, and size cap).
2. Browser uploads **direct to Supabase Storage** — the file never passes through
   a Vercel function, so the 100 MB body limit and function duration are non-issues
   and large video uploads don't time out.
3. On success the browser calls `POST /api/admin/media` to record the row; the
   server verifies the object exists before inserting.
4. Two buckets: `media-public` (published, CDN-cached) and `media-private`
   (drafts, submissions, anything not yet approved).
5. Delivery: images through `next/image` with the Supabase domain allowlisted in
   `next.config.ts`; video as `<video preload="metadata" poster=…>` — the promos
   are 5–11 MB, small enough to serve directly without a transcode step.
6. Publishing calls `revalidateTag('events' | 'media' | …)` so the static public
   pages refresh without a redeploy.

The four existing promos (`3 HEADLINERS`, `BAE.Wave`, `GABRL`, `LIAM DEVER`) are
the seed data — they prove the pipeline on real files on day one.

---

## 6. Portal surface

```
/admin                    dashboard — submissions this week, next event, storage used
/admin/events             list · create · edit (series, date, venue, RSVP toggle)
/admin/media              library — grid, drag-drop upload, alt text, tags, search
/admin/pages              page + section editor
/admin/opportunities      the six involvement tracks: copy, CTA, enable/disable
/admin/submissions        inbox: filter by interest_type, status, CSV export
/admin/sponsors           logos, tiers, links
/admin/settings           org profile, users & roles (owner only)
```

Visual language: dark glass tiles, magenta accent, animated counters — i.e. the
`OrganizerDashboard` look, rebuilt on Tailwind v4 tokens instead of inline styles.

---

## 7. Sequencing

Each phase ends with something demoable to the client.

| Phase | Deliverable |
|---|---|
| **0. Sep 17 ballot** ⚠️ | **Deadline-driven, jumps the queue.** Performer entry (admin) + public voting page + **live leaderboard** for the final Spotlight Connects event. Needs auth, media, events, and the voting tables — nothing else. Load-test it at venue scale before the night. |
| **A. Public pages** | Build the routes the nav already links to (About, Events, Awards, Support, Contact) from the docx copy, still statically authored. Unblocks a client review immediately. |
| **B. Auth + shell** | Supabase Auth, `profiles`, roles, `proxy.ts` guard, `/admin` shell with the dashboard tiles. |
| **C. Media library** | Signed uploads, storage buckets, grid UI, seed the four promos. *This is the "wow" demo.* |
| **D. Events CMS** | `event_series` + `events` CRUD; the public `/events` page reads from the DB. Content goes live without a deploy. |
| **E. Pages + opportunities** | Section editor; homepage and Get Involved read from the DB. |
| **F. Submissions inbox** | Triage, assign, notes, CSV export. Retires the mock XLSX export. |
| **G. Buckets seam** | Flip `org.buckets.passport`; content and RSVP events start appending to `passport_entries`. No UI change. |

---

## 8. Client decisions — status

Answered 2026-09-02:

- **Artist Fund payments** → a **QR code + Cash App link**. No processor, no
  checkout, no compliance surface. The URL lives on the `artist-fund` row in
  `opportunities`; the QR is a `media_assets` row. Note we will have **no
  donation totals** — that data stays in Cash App, so don't build a `donations`
  table that can never be filled.
- **Awards voting** → **in scope**, but **crowd voting for favorite performer at
  the Sep 17 event comes first**. Team enters performers with photo, info, and
  sample-content links; the audience votes on the night. The annual Awards ballot
  reuses the same tables later.

Still open:

1. Who gets logins, and at what role? (Owner + how many editors? Do photographers
   really get `media` accounts, or do they keep emailing files?)
3. RSVP: capture in-house (the `rsvps` table above) or keep pointing at an external
   form? The brief says RSVP is encouraged but not required.
5. ~~Are live tallies visible during voting?~~ **Yes — live leaderboard**,
   confirmed 2026-09-02, along with the 2026 dates.

---

## 8b. The Sep 17 deadline

**Confirmed with the client: the series is 2026.** The final event is
**Sep 17, 2026** — about two weeks out. The voting feature has a real-world date
attached, which is why it sits ahead of the rest of the CMS in §7.

The leaderboard is live during voting, which makes the tally a **public read of
private data**: `votes` rows hold a voter token and a hashed IP and must stay
invisible to the anon key, while the aggregate has to be visible to everyone in
the room. That's a `security definer` tally view with `security_invoker = false`,
explicitly commented — the Supabase default of `security_invoker = true` would
inherit the anon caller's RLS on `votes` and quietly return zeros all night.

Delivery should be **polling, not websockets**. Venue wifi drops sockets, and a
dropped socket looks like a frozen leaderboard on stage; a failed poll just
retries. Cache the tally endpoint ~2s so a few hundred phones polling in sync
collapse into one query, and make sure the route isn't swept into the app's
default static prerendering.

Voting is also the one anonymous *write* path in the system. The honest framing:
a cookie token plus a venue access code makes casual double-voting annoying and
blocks remote brigading, but it is deterrence, not integrity. Keeping raw vote
rows (rather than a counter) is what lets organizers invalidate a suspicious block
and recount. If the client needs a defensible result, that's SMS verification and
a participation cost — their call, and worth asking before the night.

One trap worth naming here because it would fail loudly and in public: **do not
rate-limit votes by IP.** The whole room will be behind the venue's NAT on one
address.

---

## 9. Decisions still to make (engineering)

- Rich text: store Markdown or a JSON block format? Markdown is simpler; blocks
  survive redesigns better. Leaning Markdown for `body`, JSON for `page_sections`.
- Do we need image derivatives (thumbnails) at upload time, or is `next/image`
  on-demand optimization enough? Probably enough at this traffic.
- ~~Where the migrations live~~ — **decided 2026-09-02: `~/Desktop/DNVRSPOTLGHTSB/SPOTLGHTSB`
  is authoritative.** Every table above is added there; `app/supabase/migrations/`
  keeps a synced convenience copy. The backend instance has been briefed:
  `~/Desktop/DNVRSPOTLGHTSB/SPOTLGHTSB/AGENT_BRIEF.CMS.md`.
