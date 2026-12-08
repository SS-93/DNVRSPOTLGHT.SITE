# Dev Tasks — 2026-12-06 (Client Email & Meeting Notes)

> Source: Denver Spotlight Team email + founder meeting notes (2026-12-06).
> Scope: 18 items total — 17 high-priority client items (item 0 from meeting notes, items 1–13 from client email, items 14–16 from postscript) + 1 lower-priority Backstage enhancement (item 17: Chorus Dev Requests & Agent-Ready Update Plans).
> Investigated against the current codebase and live Supabase schema (`ouhqiyosgljryivhmquv`) so every agent has exact file paths, root causes, and clean non-overlapping boundaries.

---

## Summary & Agent Assignment

| Agent | Workstream | Tasks | DB Migration? |
| :--- | :--- | :--- | :--- |
| **Agent A** | Navigation, Copy, Cursor & Static Pages | 0, 5, 6, 7, 9, 10, 11, 12, 13 | No |
| **Agent B** | Forms (Performer Interest & Nomination) | 1, 2 | No |
| **Agent C** | Awards Categories (Approval Queue, Toggle, Group Tags & Drag-to-Reorder) | 3, 4, 16 | Yes (`award_categories.group_tag`) |
| **Agent D** | Zine Upload/Edit Fix & Gallery Albums + Photo Locations | 8, 14, 15 | Yes (`media_assets.location`, `gallery_albums`) |
| **Agent E** *(Lower Priority)* | Chorus Dev Requests → Developer Email & Agent-Ready Plans | 17 | Optional (`dev_requests` table or `inquiries` reuse) |

> **Execution order:** Run the single combined Supabase migration first (or let Agent C and Agent D coordinate their two additive migrations), then run Agents A, B, C, and D in parallel — their file ownership does not overlap. Final pass: Architect/Coordinator runs `npx tsc --noEmit`, `npx eslint`, `npm run build`, and end-to-end verification.

---

## Confirmed Decisions

1. **LinkedIn URL (Tasks 5 & 6):** ✅ `https://www.linkedin.com/company/denver-spotlight/` (Linktree reference: `https://linktr.ee/dnvrspotlight`).
2. **Awards submenu in Hamburger Menu (Tasks 10–12):** ✅ Dedicated top-level **Awards** (`/events/awards`) submenu containing `Submit a Category`, `Nominate`, `Vote`, `Check My Nomination`; remove duplicate `Denver Spotlight Awards` from `Events` and remove duplicates (`Spotlight Connects` + the 4 awards links) from `Extras`. Footer strictly renders the 6 sections: `About`, `Events`, `Get Involved`, `Contact`, `Extras`, `Gallery`.
3. **Nomination Form Step 1 required fields (Task 2):** ✅ All 8 fields required; link fields (`website`, `music_video`, `epk`) use `type="text"` with placeholder/hint noting users can enter `N/A` if not applicable so non-musicians aren't blocked.
4. **Public grouping of awards by tag (Task 4):** ✅ Group by the 8 tags on **both** `/events/awards` AND Step 2 of `/awards/nominate`.
5. **Disabled Category Submissions UX (Task 3):** ✅ Hide the "Submit a Category" card from homepage `PathChooser` when disabled; direct visits to `/awards/suggest` display "Category submissions are temporarily closed" and server submissions are blocked.
6. **Execution order:** ✅ Launch Agents A–D in parallel now (17 priority items), then Agent E (Chorus Dev Requests) immediately after.

---

## Detailed Task Breakdown

---

### Agent A — Navigation, Copy, Cursor & Static Pages

**Owned files:**
- `app/page.tsx`
- `config/organization.ts`
- `config/content.ts`
- `components/site/SiteMenu.tsx`
- `components/site/Footer.tsx`
- `components/home/NextShowCard.tsx`
- `app/contact/page.tsx`
- `app/awards/hall-of-fame/page.tsx`

#### Task 0 — Remove "Scrabble snake" cursor & restore normal cursor
- **Findings:** `app/page.tsx` wraps `<AwardsHero />` in `<GlyphStream characters="VOTE NOW" ... autoplay>`, which draws a trailing snake of square character tiles following the pointer / wandering on screen.
- **Change:** Remove `<GlyphStream>` from `app/page.tsx` so `<AwardsHero />` renders directly inside `<ArrivalIntro>` with the normal system cursor.

#### Task 5 — Contact Page Updates
- **Findings:** `app/contact/page.tsx` renders `<FaqAccordion items={faq} />` (lines 56–59) and maps `org.socials` (lines 41–51).
- **Change:**
  1. Remove the FAQ `<Section>` and unused `FaqAccordion` / `faq` / `Eyebrow` imports from `app/contact/page.tsx`.
  2. Replacing `Spotlight Connects` with `LinkedIn` in `org.socials` (`config/organization.ts`) updates the Contact page automatically.

#### Task 6 — Hamburger Menu Social Link Update
- **Findings:** `components/site/SiteMenu.tsx` (lines 312–328) renders `org.socials` in the bottom-right of the full-screen menu overlay.
- **Change:** Replace `{ label: "Spotlight Connects", href: "https://instagram.com/spotlightconnects" }` with `{ label: "LinkedIn", href: "https://www.linkedin.com/company/denver-spotlight/" }` in `config/organization.ts`.

#### Task 7 — Spotlight Connects "See the Season" Button Routing
- **Findings:** `components/home/NextShowCard.tsx` (lines 44–47) sets `action = "See the season"` and `linkHref = "/events/spotlight-connects"` when `betweenSeasons` is true (rendered on `/connects` via `Facade.tsx`).
- **Change:** Update `linkHref` when `betweenSeasons` is true from `"/events/spotlight-connects"` to `"/events/awards"`.

#### Task 9 — Hall of Fame Page ("Under Construction")
- **Findings:** `app/awards/hall-of-fame/page.tsx` currently renders `HallOfFameClient` with 3 fallback placeholder inductees (`DEFAULT_INDUCTEES`).
- **Change:** Replace the public render in `app/awards/hall-of-fame/page.tsx` with a clean Cosmic Editorial Noir **"Under Construction / Coming Soon"** view (branded badge, short explanation, CTA links back to `/events/awards` and `/awards/nominate`). Keep `HallOfFameClient.tsx` and `/backstage/hall-of-fame` intact so staff can continue curating inductees in Backstage and flip the page live when ready.

#### Task 10 & Task 11 — Hamburger Menu: Extras Cleanup & Awards Submenu
- **Findings:** `config/organization.ts` (`org.nav`) currently has:
  - `Events` → `Denver Spotlight Awards` (`/events/awards`), `Spotlight Connects` (`/events/spotlight-connects`).
  - `Extras` → includes duplicate `Spotlight Connects` plus `Submit a Category`, `Nominate`, `Vote`, `Check My Nomination`, `Hall of Fame`, `Cultural Zine`, `Artist Fund`, `Gallery`, and dev-only `preview: true` wireframes.
- **Change:**
  1. Remove `Spotlight Connects` from `Extras`.
  2. Move `Submit a Category` (`/awards/suggest`), `Nominate` (`/awards/nominate`), `Vote` (`/vote`), and `Check My Nomination` (`/awards/status`) out of `Extras` into the `Awards` submenu (either a dedicated top-level `Awards` parent or nested submenu under `Events → Denver Spotlight Awards` per Open Question #2; update `SiteMenu.tsx` if 3rd-level children are chosen).
  3. Confirm `/extras` (`app/extras/page.tsx`) continues to reflect the remaining `Extras` children automatically.

#### Task 12 — Footer Link Menu Simplification
- **Findings:** `components/site/Footer.tsx` (lines 8–10) currently flattens `visibleNav(org.nav)` AND all `item.children`, outputting every individual child page link.
- **Change:** Render only the 6 requested main navigation sections in the footer:
  - `About` (`/about`)
  - `Events` (`/events`)
  - `Get Involved` (`/get-involved`)
  - `Contact` (`/contact`)
  - `Extras` (`/extras`)
  - `Gallery` (`/gallery`)
  - Remove all 14 individual child links listed by the client (`Denver Spotlight Awards`, `Spotlight Connects`, `Sponsors`, `Vendors`, `Volunteers`, `Paparazzi`, `Performers`, `Hall of Fame`, `Cultural Zine`, `Artist Fund`, `Submit a Category`, `Nominate`, `Vote`, `Check My Nomination`).

#### Task 13 — Landing Page Verbiage Update
- **Findings:** `config/content.ts` line 172 has `when: "Late February 2027"`, consumed by `components/home/AwardsHero.tsx` and `app/events/awards/page.tsx`.
- **Change:** Update `when` to `"Coming February 2027"`.

**Acceptance (Agent A):** Normal cursor on `/`; `"Coming February 2027"` on `/` and `/events/awards`; Contact has no FAQ and shows LinkedIn; Hamburger menu shows LinkedIn bottom-right, no Spotlight Connects under Extras, and all 4 Awards actions grouped under Awards; Footer shows only the 6 requested links; `"See the season"` routes to `/events/awards`; `/awards/hall-of-fame` displays Under Construction.

---

### Agent B — Forms (Performer Interest Form & Nomination Form)

**Owned files:**
- `components/forms/PerformerInterestForm.tsx` *(new)*
- `app/get-involved/[slug]/page.tsx`
- `lib/schemas/inquiry.ts`
- `lib/inquiry.ts`
- `lib/email.ts`
- `app/api/inquiries/route.ts`
- `app/awards/nominate/NominateForm.tsx`
- `lib/actions/nominations.ts`

#### Task 1 — Performer Interest Form Overhaul
- **Findings:** `/get-involved/performers` (`app/get-involved/[slug]/page.tsx`) currently renders the generic `<InquiryForm defaultInterest="performer" />` with only Name, Email, Phone (optional), Organization, Interest Type, and Message.
- **Change:**
  1. Create `components/forms/PerformerInterestForm.tsx` matching the existing Cosmic Editorial Noir glass/SilkWaves card aesthetic, honeypot protection, and `/api/inquiries` submission flow, with the exact requested fields:
     - **Required:**
       - `artist_name` — Artist / Stage Name or Team Name
       - `email` — Email Address (`type="email"`)
       - `name` — Full Contact Name
       - `phone` — Phone Number (`type="tel"`)
       - `instagram` — Instagram Handle
       - `epk_bio` — EPK Link / Artist Bio (textarea or text input accepting a URL and/or bio)
       - `music_clean` — Is your music clean (no profanity or explicit language)? (`Yes` / `No` radio group)
       - `performer_type` — Type of Performer (`Singer`, `Rapper`, `DJ`, `Band`, `Poet`, `Comedian`, `Dancer`, `Other` select or pill/radio selector)
       - `performance_video` — Link to a Performance Video (`type="url"`)
     - **Optional:**
       - `additional_info` — Additional Links / Information (textarea)
     - Consent checkbox + submit button.
  2. Render `<PerformerInterestForm sourcePage="/get-involved/performers" />` on `app/get-involved/[slug]/page.tsx` when `track.slug === "performers"` (keep `<InquiryForm />` for all other tracks).
  3. Extend `lib/schemas/inquiry.ts`, `lib/inquiry.ts`, and `lib/email.ts` so performer submissions validate all 9 required fields server-side, display every field cleanly as labeled rows in the team notification (`dnvrspotlight@gmail.com`) and submitter receipt emails, and store a clean formatted summary in `inquiries.message` + `organization = artist_name` (no DB schema migration required).

#### Task 2 — Nomination Form Updates
- **Findings:** `app/awards/nominate/NominateForm.tsx`:
  - Step 1 ("Who Are You Nominating?") currently only requires `candidate_name` and `discipline` in `validateStep(0)` and `lib/actions/nominations.ts`.
  - Lines 309–325 render an inline purple callout box: *"Interested in performing live at Denver Spotlight showcases / Awards Gala?"* (`wants_to_perform` checkbox).
- **Change:**
  1. Remove the `wants_to_perform` callout box from `NominateForm.tsx` and remove `wants_to_perform` / `[PERFORMANCE REQUESTED]` handling from `lib/actions/nominations.ts`.
  2. Make **all** remaining fields in Step 1 ("Who Are You Nominating?") required:
     - `candidate_name` (Artist / Creator / Project Name)
     - `discipline` (Primary Discipline)
     - `city` (City / Neighborhood)
     - `website` (Website / Portfolio Link)
     - `instagram` (Instagram Handle)
     - `music_video` (Music Video / Live Reel Link)
     - `epk` (EPK / Press Kit Link)
     - `bio` (Artist Bio & Background)
  3. Add `*` required indicators on all Step 1 labels, enforce all 8 fields in `validateStep(0)` (so users cannot advance to Step 2 with blanks), and mirror validation server-side in `submitPublicNominationAction` (`lib/actions/nominations.ts`).
  4. **Opaque wizard cards (no see-through):** Make each `ClickStack` step card in `NominateForm.tsx` fully opaque (`bg-[#06060a]` / `bg-black` instead of `bg-black/75`) and hide/disable pointer events on inactive stacked cards' content so users never see through to the next step behind the current card.

**Acceptance (Agent B):** Submitting `/get-involved/performers` enforces all 9 required fields, accepts optional additional info, persists to `inquiries`, and sends formatted email notifications; `/awards/nominate` has no "Interested in Performing?" box and blocks advancing past Step 1 or submitting if any Step 1 field is empty.

---

### Agent C — Awards Categories: Approval Queue, On/Off Toggle, Group Tags & Drag-to-Reorder

**Owned files:**
- Supabase migration: `add_award_category_group_tag` (`ALTER TABLE public.award_categories ADD COLUMN IF NOT EXISTS group_tag text;`)
- `lib/awards-tags.ts` *(new — canonical tag constants & helper)*
- `lib/actions/categories.ts`
- `app/backstage/(staff)/categories/page.tsx`
- `app/backstage/(staff)/categories/CategoryManager.tsx`
- `app/awards/suggest/page.tsx`
- `app/events/awards/page.tsx`
- `components/awards/PathChooser.tsx`
- `components/home/AwardsHero.tsx` *(only to pass `categorySubmissionsEnabled` prop to `PathChooser`)*

#### Task 3 — Category Suggestions Pending Approval Queue & On/Off Toggle
- **Findings:**
  - `submitCategorySuggestionAction` (`lib/actions/categories.ts`) already inserts into `inquiries` (`interest_type = 'category_suggestion'`, `status = 'new'`) rather than `award_categories`, so suggestions do not auto-activate — **however**:
    1. `archiveSuggestionAction` tries to update `reviewed_by` and `reviewed_at` on `inquiries`, columns that **do not exist** in the live `inquiries` table (silent failure).
    2. Adopting a suggestion via "Adopt Category" pre-fills the Add Category panel, but never marks the suggestion as `approved`, leaving it sitting in the queue forever.
    3. There is no toggle to enable/disable public category submissions.
- **Change:**
  1. **Pending Approval Queue (`CategoryManager.tsx` + `lib/actions/categories.ts`):**
     - Partition the Community Suggestions tab into clear status pills/filters: **Pending** (`status = 'new' | 'pending'`), **Approved** (`status = 'approved'`), and **Rejected / Archived** (`status = 'rejected' | 'archived'`).
     - Fix `archiveSuggestionAction` (remove non-existent `reviewed_by`/`reviewed_at` columns; update `status` only and write to `audit_log`).
     - Add `approveSuggestionAction` (one-click or modal with editable Name, Description, Eligibility, and **Group Tag**) that inserts into `award_categories` (`is_open: true` or draft toggle) AND marks the `inquiries` row `status = 'approved'`, so newly suggested categories only enter the live nomination form after explicit staff approval.
     - Add `rejectSuggestionAction` (`status = 'rejected'`).
  2. **Enable/Disable Category Submissions Toggle:**
     - Store `category_submissions_enabled: boolean` (default `true`) inside `seasons.rules` JSONB on the active season (already exists in DB, zero schema change).
     - Add server helper `getCategorySubmissionsEnabled()` + staff action `toggleCategorySubmissionsAction(enabled: boolean)` with audit logging and `revalidatePath` for `/`, `/awards/suggest`, `/events/awards`, and `/backstage/categories`.
     - Add a clear toggle card in `Backstage → Categories` header/sidebar showing live status (`Accepting Category Suggestions` vs `Submissions Closed`).
     - Enforce server-side in `submitCategorySuggestionAction` (return `"Category submissions are currently closed."` if disabled).
     - Update `app/awards/suggest/page.tsx` to render a clean **"Category Submissions Closed"** message instead of `<SuggestForm />` when disabled.
     - Update `AwardsHero.tsx` → `PathChooser.tsx` to reflect the toggle state (hide card or show "Temporarily Closed" per Open Question #5).

#### Task 4 — Award Category Tags / Grouping
- **Findings:** `award_categories` currently has columns `id, org_id, season_id, name, slug, description, eligibility, sort_order, is_open, created_at, updated_at` — no grouping tag column. `app/events/awards/page.tsx` currently shows static text and does not render the official award categories at all.
- **Change:**
  1. **Migration:** Add `group_tag text` column to `public.award_categories` (nullable for backwards compatibility).
  2. **Canonical Tag List (`lib/awards-tags.ts`):**
     - `MEDIA, JOURNALISM, & CONTENT`
     - `WRITING & SCREEN PERFORMANCE`
     - `CREATIVE & VISUAL MEDIA`
     - `BEAUTY, FASHION & MODELING`
     - `DANCE`
     - `COMMUNITY & ORGANIZATIONS`
     - `MUSIC INDUSTRY & BUSINESS`
     - `MUSIC ARTISTS & CREATORS`
  3. **Backstage Categories UI (`CategoryManager.tsx` + `lib/actions/categories.ts`):**
     - Add `group_tag` dropdown to the Create Category wizard (Single & Multi), Bulk Paste (optional default tag for pasted categories), Approve Suggestion modal, and Edit Category form (`CategoryRow`).
     - Display the assigned tag badge on each category row, plus a tag filter bar in Backstage so staff can inspect awards by group.
     - Preserve `group_tag` in `PublishButton` hidden inputs so one-click Publish doesn't clear it.
  4. **Public Awards Page (`app/events/awards/page.tsx`):**
     - Fetch open `award_categories` (`is_open = true`, ordered by `sort_order`) and render an **"Official Award Categories"** showcase grouped under the 8 tag headings (only showing non-empty groups, plus an "Additional Categories" section for any untagged categories).
     - *(Coordinate with Agent B if Open Question #4 confirms grouping on `/awards/nominate` Step 2 as well.)*

#### Task 16 — Drag-to-Reorder Awards in Backstage
- **Findings:** `award_categories` already has a `sort_order` integer column (currently edited manually one category at a time via a numeric input inside Edit). Both `/events/awards` and `/awards/nominate` query `award_categories` ordered by `sort_order ASC`.
- **Change:**
  1. Add `reorderCategoriesAction(orderedIds: string[])` in `lib/actions/categories.ts` (staff-gated `"season"`), updating `sort_order` (`1..N`) in Supabase scoped to `org_id`, logging an audit event (`category.reordered`), and revalidating `/backstage/categories`, `/events/awards`, and `/awards/nominate`.
  2. Add drag-to-reorder to the Active Categories list in `CategoryManager.tsx` with a clear drag handle (`GripVertical` from `lucide-react`), optimistic UI ordering + save status feedback, and accessible move up/down button fallback. When a group-tag filter is active, dragging reorders within that group while preserving relative positions of other groups.

**Acceptance (Agent C):** Staff can approve/reject pending suggestions (never auto-live), toggle category submissions on/off with immediate public effect, assign any of the 8 tags when creating/editing awards, drag-and-drop to reorder awards (persisting `sort_order` across reloads and public pages), and see awards grouped cleanly by tag on `/events/awards`.

---

### Agent D — Zine Upload/Edit Fix & Gallery Albums + Photo Location Tagging

**Owned files:**
- Supabase migration: `add_gallery_albums_and_media_location` (`ALTER TABLE public.media_assets ADD COLUMN IF NOT EXISTS location text;` + `CREATE TABLE IF NOT EXISTS public.gallery_albums (...)` with RLS + seed of existing 3 albums)
- `next.config.ts`
- `lib/actions/zine.ts`
- `app/backstage/(staff)/zine/page.tsx`
- `app/backstage/(staff)/zine/ZineManager.tsx`
- `lib/actions/media.ts`
- `app/backstage/(staff)/media/page.tsx`
- `app/backstage/(staff)/media/MediaManager.tsx`
- `app/gallery/page.tsx`
- `app/gallery/GalleryClient.tsx`

#### Task 8 — Review & Fix Zine Upload + Add Edit/Update
- **Root Causes Diagnosed:**
  1. **Payload limit failure:** `next.config.ts` has no `experimental.serverActions.bodySizeLimit` (defaults to **1 MB**), and Vercel Serverless Functions cap request bodies at **4.5 MB**. Sending cover + PDF/video + multiple spread pages through `uploadZineIssueAction` Server Action fails on real files.
  2. **Broken modal form submission:** `ZineManager.tsx` lines 120–123 wrap the `useActionState` dispatch in `async (fd) => { await action(fd); setIsAddOpen(false); }`, closing the modal immediately before the upload finishes and hiding validation/upload errors.
  3. **Missing update flow:** Only upload and delete exist — staff cannot edit/update an existing zine issue's metadata, cover, primary PDF/video, or spreads.
  4. *(Verified live in Supabase: `zines` storage bucket exists and is `public: true`.)*
- **Fix:**
  1. **Direct-to-Supabase Signed Upload Flow:**
     - Add `createZineUploadUrlsAction` (`lib/actions/zine.ts`, staff-gated `"content"`) using `admin.storage.from("zines").createSignedUploadUrl(path)` for cover, optional primary PDF/video, and any spread pages.
     - Client uploads files directly from browser to Supabase Storage via `PUT` (bypasses both 1 MB Next.js and 4.5 MB Vercel limits; shows real upload progress & per-file error messages).
     - Client calls `createZineIssueAction` / `updateZineIssueAction` with metadata + public URLs to persist into `organizations.config_overrides.zines` and write an audit log entry.
  2. **Full Edit / Update Support (`ZineManager.tsx`):**
     - Add an **Edit** button on every published zine card opening a modal pre-filled with title, issue number, season, format kind, description, current cover, current primary PDF/video, and current spread pages (with ability to replace cover/PDF/video, append new spreads, or remove existing spreads).
     - Fix modal lifecycle: only close on confirmed success, keep errors visible inside the modal, show upload progress state.
  3. Also set `experimental: { serverActions: { bodySizeLimit: "10mb" } }` in `next.config.ts` as defense-in-depth for other form actions.

#### Task 14 — Gallery Albums: Create & Edit in Backstage
- **Findings:** Albums/collections are currently hardcoded as 3 constants (`gala-2026`, `connects`, `backstage`) in both `app/backstage/(staff)/media/MediaManager.tsx` and `app/gallery/GalleryClient.tsx`.
- **Change:**
  1. **Migration:** Create `public.gallery_albums` table (`id uuid pk`, `org_id uuid not null`, `slug text not null`, `title text not null`, `description text`, `sort_order int default 0`, `created_at`, `updated_at`, unique `(org_id, slug)`), enable RLS (public read, staff `media`/`editor`/`owner` write), and seed the 3 existing albums (`gala-2026` → `"Awards Gala 2026"`, `connects` → `"Spotlight Connects"`, `backstage` → `"Backstage & Studio"`) so all existing `media_assets.tags` continue working seamlessly.
  2. **Backstage Albums UI (`MediaManager.tsx` + `lib/actions/media.ts`):**
     - Add `createAlbumAction`, `updateAlbumAction`, and `deleteAlbumAction` (staff-gated, with audit logs and `revalidatePath("/gallery")` + `revalidatePath("/backstage/media")`).
     - Add an **"Albums"** management panel/tab in `/backstage/media` where staff can create new albums (Title, auto-slug, Description, Display Order) and edit existing albums (rename, update description/order).
     - Populate the Album/Collection dropdowns on both the Upload form and Edit Photo form dynamically from `gallery_albums`.
  3. **Public Gallery (`app/gallery/page.tsx` + `GalleryClient.tsx`):**
     - Load albums dynamically from `gallery_albums` and render filter pills (`All Event Media` + every album) and album labels dynamically.

#### Task 15 — Photo Location Tagging
- **Findings:** `media_assets` currently stores `credit` (photographer) but has no `location` field.
- **Change:**
  1. **Migration:** Add `location text` column to `public.media_assets`.
  2. **Backstage Media (`MediaManager.tsx` + `lib/actions/media.ts`):**
     - Add a **Location** field (e.g., `"Number 38 · RiNo"`, `"Ogden Theatre"`) right alongside **Photographer Credit** in both the Upload form and the inline Edit form.
     - Display the location pill/label on each asset card in Backstage.
     - *(Bonus stability fix while in `lib/actions/media.ts`)*: Switch media file upload to the same signed-URL direct upload flow so 15 MB photos and 50 MB videos also succeed cleanly on Vercel instead of hitting the 1 MB / 4.5 MB action limit.
  3. **Public Gallery (`app/gallery/page.tsx` + `GalleryClient.tsx`):**
     - Pass `location` on `GalleryPhoto`, display it cleanly on photo cards and in the Lightbox modal alongside Photographer Credit (with a `MapPin` icon), and allow optional quick filtering or clean attribution display.

**Acceptance (Agent D):** Staff can upload large zine covers/PDFs/videos/spreads without size errors, publish them to `/zine`, and edit existing issues; staff can create and edit gallery albums from `/backstage/media`; staff can tag locations on photos on upload and edit, and locations display cleanly on `/gallery`.

---

### Agent E *(Lower Priority / Wave 3)* — Chorus Dev Requests & Agent-Ready Update Plans

**Owned files:**
- `lib/server/env.ts` *(add optional `devInboxEmail` / `DEV_INBOX_EMAIL`)*
- `lib/server/gemini.ts` *(add `formatDevRequestPlan()`)*
- `lib/server/email-templates.ts` *(add `devRequestPlanEmail()`)*
- `lib/actions/chorus.ts` *(add `submitDevRequestAction()` + `listDevRequestsAction()`)*
- `components/backstage/ChorusAssistant.tsx` *(add "Send Dev Request" toggle/flow + preview/confirm card)*
- Optional migration: `add_dev_requests` table (or reuse `inquiries` with `interest_type = 'dev_request'`)

#### Task 17 — Team → Chorus → Developer Update Pipeline
- **Goal:** Let Denver Spotlight staff message **Chorus** directly in Backstage when they spot bugs or want site updates, have Chorus turn their plain-English message into a structured **agent-ready site update plan**, store a copy, and email it to the developer (`DEV_INBOX_EMAIL`).
- **Flow:**
  1. In `ChorusAssistant.tsx`, add a **"Request Site Update / Report Issue"** quick action (and support turning any active Chorus conversation into a dev request with one click).
  2. Chorus captures the staff member's name, email, role, current Backstage screen/route, and their request (plus optional conversation history).
  3. `formatDevRequestPlan()` in `lib/server/gemini.ts` formats the request into clean, copy-pasteable agent markdown:
     - **Title & Priority** (`Bug` / `Content` / `Feature`)
     - **Requested By & Screen Context**
     - **Original Team Request** (verbatim)
     - **Structured Requirements & Acceptance Criteria**
     - **Likely Affected Routes / Files** (mapped from a compact site-map prompt)
     - **Agent Prompt Block** (ready to paste directly into an agent session or `agents/DEV.*.md`)
  4. Staff previews the formatted plan in Chorus and clicks **Send to Developer** → `submitDevRequestAction`:
     - Persists the request + formatted markdown plan in Supabase (`dev_requests` table or `inquiries` with `interest_type = 'dev_request'`).
     - Sends a cleanly styled Resend email (`devRequestPlanEmail`) to `DEV_INBOX_EMAIL` (with `replyTo` set to the staff member's email and a copyable markdown block).
     - Logs an audit entry (`chorus.dev_request_sent`) and confirms delivery in the Chorus thread.
  5. *(Note while in `lib/server/gemini.ts`)*: Verify/make the Gemini model string configurable via `GEMINI_MODEL` env var so Chorus never breaks on model deprecations.

**Acceptance (Agent E):** Any Backstage staff member can send a site update request through Chorus, preview the AI-formatted agent-ready plan, submit it, and the developer receives the structured email + saved record in Supabase.

---

## Estimated Timeline (for Client Reply)

| Phase | Scope | Estimate |
| :--- | :--- | :--- |
| **Wave 1 (Parallel)** | Agent A (cursor, copy, Contact, LinkedIn, nav/footer, Hall of Fame, Connects button) + Agent B (Performer Interest Form, Nomination Form) | ~0.5 day |
| **Wave 2 (Parallel)** | Agent C (Category approval queue, submission toggle, 8 award group tags + public grouping) + Agent D (Zine signed-URL upload & edit, Gallery albums create/edit, Photo location tagging) | ~1 day |
| **QA & Deploy** | Build verification, Supabase migrations applied, production smoke test across all forms/uploads/emails | ~0.5 day |
| **Total** | Full delivery & production verification | **~2 days** (once Open Questions above are confirmed) |

---

## Completion Status & Final State Addendum (Updated 2026-12-08)

All 18 items in this 12/06 plan (Agents A–E) were **completed, verified, and shipped to `main`**, followed by a second wave of client & Chorus-driven enhancements on **Dec 6–8, 2026** (through commit `1b1cd5e`).

- **Note on Task 0 (Cursor):** Per subsequent client feedback, the homepage snake cursor (`GlyphStream`) was restored on `/` while keeping `CustomCursor` hover-reveal previews on `/get-involved/sponsors`.
- **Note on Task 2 (Submission Form):** Verbiage updated from `nomination` → `submission`, max categories raised to **10** (UI + server + `seasons.rules`), and Instagram handle strictly required.
- **Note on Task 9 (Hall of Fame):** Evolved from static Under Construction into a live **7.7s `AstralShell` orb intro → frosted-gloss `PassageGallery` Coming Soon + Notify signup**, with full album/theme curation (`3D Globe`, `Passage`, `Grid`) ready in Backstage.
- **Note on Emails (Resend Quota):** Internal org-bound notifications to `dnvrspotlight@gmail.com` / `@denverspotlight.org` are now halted at the mailer layer to protect the 100/day Resend limit; all records persist in Supabase and export via the new Backstage Excel Report Generator (`/backstage/reports`).

👉 **See [`agents/DEV.2026-12-08.md`](./DEV.2026-12-08.md)** for the full Dec 6–8 final-state timeline, complete live sitemap status, pending features/pages, and Chorus usage log.
