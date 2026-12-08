# Denver Spotlight — Dev Log & Platform Status (2026-12-08)

> **Last Verified Commit:** `1b1cd5e` (`origin/main`)  
> **Stack:** Next.js `16.2.9` (App Router / Turbopack) · React `19.2.4` · Tailwind CSS v4 · Supabase (`ouhqiyosgljryivhmquv`) · Resend · Gemini (`Chorus`) · ExcelJS  
> **Brand Ethos:** Cosmic Editorial Noir (`#000000` canvas, `#D50AE7` / `#a855f7` / `#9333ea` / `#d8b4fe` / `#f5d0fe` purple-only accents; zero orange/yellow on Denver Spotlight pages).

---

## Live Production Snapshot (2026-12-08)

| Metric | Live Count |
| :--- | :---: |
| **Awards Submissions (`nominations`)** | `96` |
| **Open Award Categories (`award_categories`)** | `65` *(max 10 selectable per submission)* |
| **Live Public Gallery Assets (`media-public`)** | `158` across `5` albums |
| **Registered Participants (`participants`)** | `116` |
| **Inquiries, Performers, Suggestions & Signups (`inquiries`)** | `27` |
| **Chorus Dev Conversations (`chorus_conversations`)** | `8` *(4 submitted Dev Requests + 4 drafts, 16 messages)* |

---

## Timeline of Final Shipped Changes (Dec 6 – Dec 8, 2026)

*(Consolidates final live state; intermediate experiments/reverts omitted.)*

### Dec 6, 2026 — Core Client Release, Interactive Media & Backstage Expansion
- **Awards Categories & Submission Flow (`c2aca72`, `d32e8ad`, `28ba2bb`)**
  - Added editable award category group tags (`award_categories.group_tag` + custom `EVENTS` tag), Pending Approval Queue (`Pending / Approved / Rejected`), drag-to-reorder categories, `By Tag Order` view, auto-generated hyphenated category URLs (removed user-facing "slug" wording), and Backstage On/Off toggle for public category suggestions (`seasons.rules.category_submissions_enabled = true`).
  - Grouped `/awards/nominate` Step 2 into auto-advancing tag accordions and `/events/awards` into tagged sections.
  - Built dedicated **Performer Interest Form** (`/get-involved/performers`) with all 9 required fields.
- **Zine 3D Flipbook, Gallery & Spotify Playlists (`28ba2bb`, `84557a4`)**
  - Upgraded `/zine` into an interactive **3D Digital Flipbook** (`ZineFlipbook.tsx` + `pdfjs-dist`) with browser-direct signed-URL uploads and full Edit/Update support in `/backstage/zine`.
  - Built `/gallery` with a full-screen **`BendGallery` curved tile intro curtain** (`Enter Gallery` / `Replay Tile Intro`), submission-style **`StepStatusBar` gradient hairline album selector** with prev/next arrows and centered album title/description, 3-column grid, photo location tagging, and fullscreen swipe Lightbox.
  - Added `/playlists` (**Spotlight Spotify Playlists**) + **"Submit Your Music to Be Featured"** modal and editable top running announcement banner (`/backstage/playlists` & `SiteMenu.tsx`).
- **Hall of Fame, Donate, Sponsors, About/Team/FAQ & Secret Corridor (`1a02d4a`, `1d07633`, `3b29a87`, `4ae2718`)**
  - Shipped **Hall of Fame** live at `/awards/hall-of-fame` with a fast 7.7s `AstralShell` orb intro → frosted-gloss `PassageGallery` "Coming Soon + Request to be Notified" overlay; added custom album URLs (`/awards/hall-of-fame/[slug]`), 3 view themes (`3D Globe`, `Passage`, `Grid`), mystery `?` / blur-gloss placeholders, and **`GlassCoins` WebGL2 refractive backdrop** on the Artist Induction Invite Form (`/awards/hall-of-fame/invite/[token]`).
  - Built **Donate CMS** (`/donate`, `/backstage/donate`) with Published/Draft toggle, Cash App/PayPal/Venmo/Zelle/Stripe/custom portals, QR code uploads, and drag-and-drop ordering.
  - Built **Sponsors CMS** (`/backstage/sponsors`) with logo & featured campaign media uploads, drag-and-drop ordering, and **`CustomCursor` hover-reveal media previews** on `/get-involved/sponsors`.
  - Built **About, Team & FAQ CMS** (`/backstage/about`, `/about`, `/about/team`, `/faq`).
  - Added Backstage Hamburger slide-over drawer + scroll-wheel pill nav (`BackstageNav.tsx`), reusable obsidian **`OrderedCrudTable.tsx`**, and **Backstage Users, Usage Behavior & CSV Exports** (`/backstage/users`).
  - Added breathing orbiting ring-pulse & hover underglow aura to all public form fields (`app/globals.css`, isolated from `/wf`, `/backstage`, and `/buckets`).
  - Added faint lightning `Powered by buckets.media` footer link → matrix-teal `/buckets` corridor routing inquiries strictly to `dmstest49@gmail.com`.
- **Full Mobile Responsive Sweep (`56ac94b`)**
  - Audited and resolved mobile overflow, `100dvh` iOS Safari viewport clipping, notch/bottom safe-area insets, tap targets, `StepStatusBar` wrapping, `ZineCarouselReader` grid blow-out, `ReceiptPrinter` narrow-screen width, `Hero3DCard` touch-tilt gating, and `SiteMenu` drawer overlap across 29 files.

### Dec 8, 2026 — Submissions Polish, Email Quota Guard, Creator Profiles, Excel Reports & Media Ordering
- **Halted Org-Bound Emails (`106097a`)**
  - Added `isHaltedOrgInbox()` guard in `lib/server/mailer.ts` and removed team-inbox sends in `lib/email.ts` so **zero emails go to `dnvrspotlight@gmail.com` / `@denverspotlight.org`** (preserving Resend's 100/day limit). All submissions, inquiries, and signups persist directly in Supabase & Backstage. Public confirmation receipts and `/buckets` (`dmstest49@gmail.com`) remain active.
- **Submission Form Verbiage, 10-Category Cap & Required IG (`106097a`)**
  - Updated `/awards/nominate` UI, validation, server responses, and thermal receipt labels from `nomination` → **`submission`**.
  - Increased max selectable categories per submission from 6 → **`10`** (UI + server validation + receipt + `seasons.rules.max_categories_per_nomination = 10`).
  - Strictly required a valid **Instagram handle** (rejects blank / `N/A`) on both client and server.
  - Restored homepage **`GlyphStream` snake cursor** on `/` (`app/page.tsx`) over the original `AwardsHero` spotlight beam & 3D cards.
- **Editable Creator / Artist Profile on Return Tracking Pages (`106097a`)**
  - Upgraded `/awards/status/[token]` with `CreatorProfileEditor.tsx` + token-verified `updateCreatorProfileByTokenAction`, enabling returning creators to upload/update a **Press Photo**, edit display name, pronouns, discipline, city, required IG, Website, Music Video, EPK, Spotify, TikTok, bio, public statement, and adjust up to **10 categories** while under review.
- **Backstage Custom Excel (`.xlsx`) Report Generator (`106097a`)**
  - Added `/backstage/reports` & `/api/backstage/excel-report` (`exceljs`) with **1-Click Export Everything**, 4 instant presets, worksheet + per-column pickers across all 6 datasets (**Submissions w/ All Form Fields**, **Categories & Tallies**, **Category Suggestions**, **Performers & Inquiries**, **Signups & Waitlists**, **Master Users & Emails Directory**), and date/status/category filters.
- **Site-Wide Page Titles, Subtitles & Descriptions CMS (`106097a`)**
  - Added `/backstage/pages` (`lib/page-copy.ts`, `lib/actions/page-copy.ts`) wired into **Cultural Zine (`/zine`)**, Home Hero, Gallery, Submission Form, Suggest a Category, Events, Awards Info, Playlists, Get Involved, Contact, Extras, and FAQ.
- **Backstage Gallery Photo Drag-and-Drop Ordering + Ordered List Mode (`1b1cd5e`)**
  - Applied migration `add_media_assets_sort_order` (`media_assets.sort_order` + index + backfill) and added `reorderMediaAssetsAction`.
  - Added drag-and-drop photo card reordering, Up/Down arrows, album filtering, and an alternate **Ordered List** (`OrderedCrudTable`) view in `/backstage/media`, automatically synced to public `/gallery`.

---

## Current Live Sitemap & Route Status

### Public Pages
| Route | Page | Status | Notes |
| :--- | :--- | :---: | :--- |
| `/` | Home (`ArrivalIntro` + `GlyphStream` + `AwardsHero`) | **Live** | Copy editable via `/backstage/pages` |
| `/awards/nominate` | Artist & Creator Submission Form | **Live** | Submission verbiage, 10 max categories, required IG |
| `/awards/suggest` | Submit a Category | **Live** | Open (`category_submissions_enabled = true`); toggleable in Backstage |
| `/awards/status` | Look Up Submission Status | **Live** | Redirects to private token page |
| `/awards/status/[token]` | Editable Creator Profile & Status Ledger | **Live** | Token-authenticated profile + photo upload + thermal receipt |
| `/awards/hall-of-fame` | Hall of Fame | **Live (Coming Soon)** | 7.7s `AstralShell` intro → glossed `PassageGallery` + Notify signup |
| `/awards/hall-of-fame/[slug]` | Custom Hall of Fame Album / Series | **Live** | Supports `3D Globe`, `Passage`, `Grid` themes |
| `/awards/hall-of-fame/invite/[token]` | Artist Induction Self-Service Form | **Live** | `GlassCoins` WebGL2 refractive backdrop |
| `/awards/hall-of-fame/preview` | Staff Hall of Fame Full Preview | **Preview (`noindex`)** | Full 3D Globe / Passage / Grid preview |
| `/vote` | Public Voting | **Closed (Pre-Voting)** | Displays bold Voting Closed notice until Voting Round opens |
| `/events` | Events Hub | **Live** | Copy editable via `/backstage/pages` |
| `/events/awards` | Denver Spotlight Awards Info & Categories | **Live** | Grouped open categories + editable copy |
| `/events/spotlight-connects` & `/connects` | Spotlight Connects | **Live** | Season overview & summer showcase archive |
| `/gallery` | Event Gallery | **Live** | `BendGallery` tile intro + hairline album selector + Backstage-ordered grid |
| `/zine` | The Cultural Zine | **Live** | 3D PDF/spreads Flipbook + editable title/subtitle/description |
| `/playlists` | Spotlight Spotify Playlists | **Live** | Embedded playlists + "Submit Your Music" modal |
| `/donate` | Support / Donate | **Draft / Toggleable** | Publish live anytime from `/backstage/donate` |
| `/get-involved` | Get Involved Hub | **Live** | Links to all tracks + Artist Fund |
| `/get-involved/performers` | Performer Interest Form | **Live** | 9-field custom performer form |
| `/get-involved/sponsors` | Sponsors & Partners | **Live** | CRM-driven showcase w/ `CustomCursor` hover media previews |
| `/get-involved/[slug]` | Vendors, Volunteers, Paparazzi / Media | **Live** | Track inquiry forms |
| `/artist-fund` | Artist Fund | **Live** | Community fund page |
| `/about`, `/about/team`, `/faq` | About, Team & FAQ | **Live** | Editable via `/backstage/about` & `/backstage/pages` |
| `/contact` | Contact | **Live** | General inquiry form + socials (incl. LinkedIn) |
| `/extras` | Extras Hub | **Live** | Zine, Playlists, Gallery, Hall of Fame links |
| `/buckets` | `buckets.media` Studio Inquiry Corridor | **Live (Unlisted `noindex`)** | Matrix-teal theme; emails `dmstest49@gmail.com` only |
| `/preview/hero` | Retired Hero Preview | **Redirect → `/`** | Clean redirect to live home |

### Backstage CRM (`/backstage/*`, Staff-Authenticated)
| Route | Module | Status |
| :--- | :--- | :---: |
| `/backstage` | Overview Dashboard | **Live** |
| `/backstage/reports` | **Custom Excel (`.xlsx`) Report Generator** | **Live** |
| `/backstage/users` | Users, Usage Behavior Breakdown, CSV Export & Chorus Analyst | **Live** |
| `/backstage/categories` | Categories, Group Tags, Drag Reorder & Suggestion Queue | **Live** |
| `/backstage/nominations` | Submissions Review & Status Transitions | **Live** |
| `/backstage/hall-of-fame` | Hall of Fame Inductees, Albums, Themes & Invites | **Live** |
| `/backstage/pages` | **Site-Wide Page Titles, Subtitles & Descriptions CMS** | **Live** |
| `/backstage/media` | Media Library (**Drag-and-Drop Grid + Ordered List** + Albums) | **Live** |
| `/backstage/zine` | Zine Issue Publisher & Editor (Signed-URL Uploads) | **Live** |
| `/backstage/playlists` | Spotify Playlists & Top Running Site Banner CMS | **Live** |
| `/backstage/donate` | Donate Page Publish Toggle & Ordered Portals CMS | **Live** |
| `/backstage/sponsors` | Sponsors CMS w/ Logo/Banner Uploads & Ordered Table | **Live** |
| `/backstage/about` | About, Team & FAQ CMS | **Live** |
| `/backstage/team` | Staff Roles & Invites | **Live** |

### Key API Endpoints & Sequestered Routes
- **Public APIs:** `/api/inquiries`, `/api/subscribe`, `/api/site-banner`
- **Staff APIs:** `/api/backstage/excel-report` (`.xlsx`), `/api/backstage/users-export` (`.csv`)
- **Sequestered (Isolated):** `/dia/chorus`, `/api/dia/chorus-export` (kept isolated from Denver Spotlight brand & menus), `/wf/*` (grayscale wireframes)

---

## Pending Features, Upcoming Pages & Operational Checklist

1. **Public Voting Phase (`/vote`)** — Currently intentionally closed while Submissions are active. When the committee selects Finalists, open the ballot window, populate finalists in Backstage, and switch `/vote` to active voting mode.
2. **Hall of Fame Full Reveal (`/awards/hall-of-fame`)** — Currently showing the Coming Soon frosted-gloss Passage overlay with Notify Me signups. Once inductees complete their profiles via `/awards/hall-of-fame/invite/[token]`, flip `/awards/hall-of-fame` to full interactive reveal (or publish individual season albums at `/awards/hall-of-fame/[slug]`).
3. **Donate Page Go-Live (`/donate`)** — CMS & portals are ready; org owners just need to add their live Cash App / PayPal / Venmo links and flip the **Publish /donate Live** toggle in `/backstage/donate`.
4. **Spotify Playlist Links (`/playlists`)** — Placeholder playlists show *"Playlist Link Coming Soon"* until official Spotify playlist URLs are pasted into `/backstage/playlists`.
5. **Sponsors Media Population (`/backstage/sponsors`)** — Add active Season 04 sponsors with logos + featured campaign banners to light up the `CustomCursor` hover showcase on `/get-involved/sponsors`.
6. **Resend Plan / Quota Monitoring** — Org-bound notifications are halted to stay inside the 100/day free tier while public confirmation receipts remain on. If daily public submissions + receipts exceed ~90/day, consider upgrading Resend or toggling confirmation receipts selectively.
7. **Extend `OrderedCrudTable` (Optional)** — Currently live in Donate, Sponsors, and Media Library; ready to drop into Playlists or Hall of Fame Albums if desired.
8. **Awards Date & Venue Confirmation** — Update `venue` and exact date in `config/content.ts` (and/or `/backstage/pages`) once finalized for February 2027.

---

## Chorus AI Usage Log & Updates Summary

### Logged Team Dev Requests (`chorus_conversations`)
All 4 dev requests submitted through Backstage Chorus by **Courtney Brown** (`owner`, `2026-12-06 23:28–23:32 UTC`, 8 conversation records incl. drafts) are **100% resolved and live**:

| Timestamp (UTC) | Request Title | Requested By | Resolution |
| :--- | :--- | :--- | :--- |
| `2026-12-06 23:29` | Change running banner at top of webpage (and make editable) | Courtney Brown | ✅ Shipped in `SiteMenu.tsx` + `/backstage/playlists` Banner CMS |
| `2026-12-06 23:30` | Mobile version of website (fix zoom-in/zoom-out on phones) | Courtney Brown | ✅ Shipped full 29-file mobile responsive & `100dvh` sweep (`56ac94b`) |
| `2026-12-06 23:31` | Add Denver Spotlight Awards link under Events in menu too | Courtney Brown | ✅ Restored under Events submenu in `SiteMenu` / `organization.ts` |
| `2026-12-06 23:32` | Minizine viewer option (flip through PDF like a book) | Courtney Brown | ✅ Shipped 3D Digital PDF/Spreads Flipbook on `/zine` (`ZineFlipbook.tsx`) |

*(No new Chorus dev requests logged between `2026-12-06 23:33 UTC` and `2026-12-08 02:50 PST`.)*

### Chorus System Updates
- **Backstage Audience Analyst (`/backstage/users`)**: Integrated Chorus (`lib/actions/audience-chorus.ts`) to analyze live user participation breakdowns (submissions, inquiries, performers, category suggestions, subscribers) and answer staff queries directly alongside CSV/Excel exports.
- **Dev Request Pipeline (`lib/actions/chorus.ts`)**: Continues saving structured agent-ready dev specs to `chorus_conversations` / `chorus_messages`; developer-bound alerts stay isolated from the halted Denver Spotlight org inbox.
- **DIA Chorus (`/dia/chorus`)**: Remains completely sequestered and untouched.
