import type { Metadata } from "next";
import Link from "next/link";
import {
  WfBox,
  WfButton,
  WfImage,
  WfNote,
  WfPhaseBadge,
  WfSection,
  WfSetting,
  WfSlot,
  WfTabs,
  WfText,
} from "@/components/wireframe";
import { org } from "@/config/organization";
import { ballotRule, categories, nominees, phase as seasonPhase, season, spell, verifyChannels } from "../../_data";
import { one, type SearchParams } from "../../_util";

export const metadata: Metadata = { title: "W1 Awards Home" };

type Phase = "nominations" | "voting" | "results";

const R = season.rules;

// Headline/sub copy is a CMS slot (B7); every count, date and year inside it
// is a season setting (B4, L8) and is interpolated, never typed into copy.
const HERO: Record<
  Phase,
  { headline: string; sub: React.ReactNode; cta: [string, string]; cta2: [string, string]; countdown: React.ReactNode }
> = {
  nominations: {
    headline: "Denver, who lit up your year?",
    sub: (
      <>
        Nominations for the <WfSetting k="season.name">{season.name}</WfSetting> are open. Nominate yourself in up
        to <WfSetting k="rules.maxCategoriesPerNomination">{R.maxCategoriesPerNomination} categories</WfSetting> — it
        takes about five minutes.
      </>
    ),
    cta: ["Nominate now", "/wf/awards/nominate"],
    cta2: ["See the categories", "/wf/awards/categories"],
    countdown: (
      <>
        Nominations close <WfSetting k="phases.nominations.closes">{seasonPhase("nominations").closes}</WfSetting> ·
        12d 04h 31m
      </>
    ),
  },
  voting: {
    headline: "The finalists are in. Your vote decides.",
    sub: (
      <>
        Verify once, then make your picks: <WfSetting k="rules.votesPerCategory">{ballotRule()}</WfSetting>.
      </>
    ),
    cta: ["Vote now", "/wf/awards/vote"],
    cta2: ["Meet the nominees", "/wf/awards/nominees"],
    countdown: (
      <>
        Voting closes <WfSetting k="phases.voting.closes">{seasonPhase("voting").closes}</WfSetting> · 6d 11h 02m
      </>
    ),
  },
  results: {
    headline: `The ${season.year} winners.`,
    sub: "Thank you, Denver. Here's who took home a Spotlight — and every finalist who made this season.",
    cta: ["See all winners", "/wf/awards/results"],
    cta2: ["Watch the ceremony", "/wf/gallery"],
    countdown: (
      <>
        Next season dates: <WfSetting k="seasons (next)">set in Backstage</WfSetting>
      </>
    ),
  },
};

export default async function W1Home({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const raw = one(sp.phase, "nominations");
  const phase: Phase = raw === "voting" || raw === "results" ? raw : "nominations";
  const hero = HERO[phase];

  return (
    <>
      <div className="border-b border-zinc-800 px-6 py-3 md:px-10">
        <WfTabs
          label="Preview state"
          items={(["nominations", "voting", "results"] as Phase[]).map((p) => ({
            label: p === "nominations" ? "Nominations open" : p === "voting" ? "Voting open" : "Results",
            href: `/wf/home?phase=${p}`,
            active: p === phase,
          }))}
        />
      </div>

      {/* ANIMATED LOGO BANNER (founder request) */}
      <section className="border-b border-zinc-800 px-6 py-8 md:px-10" aria-label={`${season.name} banner`}>
        <div className="mx-auto flex max-w-6xl flex-col gap-3">
          <WfSlot k="home.banner.logo_animation" type="video">
            <WfImage label={`Animated logo banner · ${org.name} Awards ${season.year}`} ratio="21/9" />
          </WfSlot>
          <div className="grid gap-3 md:grid-cols-2">
            <WfNote kind="motion" title="Animated logo banner">
              Full-width awards logo animates in <b>once</b> (≤3s: light sweep across the wordmark, then settles) and
              rests as a static logo. Never loops (L13). Under reduced motion it renders the static logo only. Asset is
              a CMS slot so the founder can swap the logo/animation per season.
            </WfNote>
            <WfNote kind="behaviour" title="Open question">
              Is this banner <b>the</b> page&rsquo;s hero moment (curtain intro resolves into it), or does it play in
              addition to the curtain? L13 allows one hero moment per page.
            </WfNote>
          </div>
        </div>
      </section>

      {/* HERO */}
      <section className="relative border-b border-zinc-800 px-6 py-section md:px-10" aria-labelledby="w1-hero">
        <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
          <div className="flex flex-col gap-5">
            <WfPhaseBadge phase={phase} />
            <WfSlot k={`home.hero.headline_${phase}`} type="text">
              <h1 id="w1-hero" className="font-impact text-display uppercase text-zinc-100">
                {hero.headline}
              </h1>
            </WfSlot>
            <WfSlot k={`home.hero.sub_${phase}`} type="text">
              <p className="max-w-xl text-body-lg text-zinc-400">{hero.sub}</p>
            </WfSlot>
            <div className="flex flex-wrap gap-3">
              <WfButton href={hero.cta[1]}>{hero.cta[0]}</WfButton>
              <WfButton href={hero.cta2[1]} variant="secondary">
                {hero.cta2[0]}
              </WfButton>
            </div>
            <p className="font-mono text-caption uppercase tracking-wider text-zinc-300">⏱ {hero.countdown}</p>
          </div>
          <div className="flex flex-col gap-3">
            <WfSlot k="home.hero.media" type="video">
              <WfImage label="Hero loop · ceremony footage (poster = LCP)" ratio="4/3" />
            </WfSlot>
            <WfNote kind="motion" title="Curtain intro">
              ≤3.5s curtain/overture on first visit only, <b>Skip</b> button top-right, short 1.2s version for
              returning visitors (localStorage), none under reduced motion. Then <code>RevealWords</code> on the
              headline. One hero moment; nothing loops forever (L13).
            </WfNote>
            <WfNote kind="data">
              <code>getSeason()</code> → current phase + window end drives headline, CTAs and countdown. Phase is
              computed server-side from season dates (B4), not hardcoded.
            </WfNote>
            <WfNote kind="a11y">
              Countdown is <b>not</b> an aria-live region (it would announce every tick); the close date is the
              accessible text.
            </WfNote>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <WfSection eyebrow="How it works" title={`${spell(season.phases.length, true)} steps to the stage`}>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(
            [
              [
                "Nominate",
                <>
                  Verify your <WfSetting k="rules.requireEmail/requireSms">{verifyChannels()}</WfSetting>, tell us
                  about your work, pick up to{" "}
                  <WfSetting k="rules.maxCategoriesPerNomination">{R.maxCategoriesPerNomination} categories</WfSetting>
                  .
                </>,
              ],
              ["Review", "The committee reviews every nomination. You follow along on your private status page."],
              [
                "Vote",
                <>
                  Denver votes for the finalists: <WfSetting k="rules.votesPerCategory">{ballotRule()}</WfSetting>.
                </>,
              ],
              ["Ceremony", "Winners are revealed live at the ceremony."],
            ] as [string, React.ReactNode][]
          ).map(([title, body], i) => {
            const p = season.phases[i];
            return (
              <li key={title}>
                <WfBox className="h-full">
                  <p className="font-mono text-xs text-zinc-500">0{i + 1}</p>
                  <h3 className="mt-2 font-heading text-title text-zinc-100">{title}</h3>
                  <WfSlot k={`home.how.step${i + 1}_body`} className="mt-2">
                    <p className="text-body text-zinc-400">{body}</p>
                  </WfSlot>
                  {p && (
                    <p className="mt-3 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                      <WfSetting k={`phases.${p.key}`}>
                        {p.closes === "—" ? p.opens : `${p.opens} – ${p.closes}`}
                      </WfSetting>
                    </p>
                  )}
                </WfBox>
              </li>
            );
          })}
        </ol>
        <WfNote kind="motion" className="mt-4">
          Steps <code>Stagger</code> in on scroll (once). Current phase step is highlighted; a <code>DrawRule</code>{" "}
          hairline connects steps on desktop.
        </WfNote>
      </WfSection>

      {/* PHASE-DEPENDENT BLOCK */}
      {phase === "voting" && (
        <WfSection eyebrow="Voting open" title="Featured nominees">
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            {nominees.map((n) => (
              <li key={n.slug}>
                <Link href={`/wf/awards/nominees/${n.slug}`} className="block">
                  <WfImage label="Portrait" ratio="3/4" />
                  <p className="mt-2 font-heading text-body text-zinc-100">{n.name}</p>
                  <p className="text-caption text-zinc-500">{n.category}</p>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <WfButton href="/wf/awards/vote">Start your ballot</WfButton>
            <WfNote kind="data">
              <code>listFinalists({`{ featured: true, limit: 6 }`})</code>. Trading-card hover tilt (GlareHover),
              disabled on touch + reduced motion.
            </WfNote>
          </div>
        </WfSection>
      )}

      {phase === "results" && (
        <WfSection eyebrow="Results" title={`${season.year} winners`}>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.slice(0, 4).map((c, i) => (
              <li key={c.slug}>
                <WfBox>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">{c.name}</p>
                  <p className="mt-2 font-heading text-title text-zinc-100">{nominees[i].name}</p>
                </WfBox>
              </li>
            ))}
          </ul>
          <WfNote kind="data" className="mt-4">
            <code>getResults(seasonId)</code> reads the public <code>results_public</code> view (published +
            closed only, S3).
          </WfNote>
        </WfSection>
      )}

      {/* CATEGORIES TEASER */}
      <WfSection
        eyebrow="The categories"
        title={
          <WfSetting k="categories.count">
            {spell(categories.length, true)} ways to shine
          </WfSetting>
        }
      >
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((c) => (
            <li key={c.slug}>
              <Link href={`/wf/awards/categories/${c.slug}`} className="block h-full">
                <WfBox className="h-full hover:border-zinc-400">
                  <h3 className="font-heading text-title text-zinc-100">{c.name}</h3>
                  <p className="mt-1 text-caption text-zinc-400">{c.blurb}</p>
                </WfBox>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-6">
          <WfButton href="/wf/awards/categories" variant="ghost">
            All categories →
          </WfButton>
        </div>
        <WfNote kind="data" className="mt-4">
          <code>listCategories(seasonId)</code> — order + copy editable in B4.
        </WfNote>
      </WfSection>

      {/* COUNTDOWN */}
      <section className="border-b border-zinc-800 bg-zinc-950 px-6 py-10 md:px-10" aria-label="Countdown">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-mono text-eyebrow uppercase tracking-[0.3em] text-zinc-500">The ceremony</p>
            <WfSetting k="season.ceremonyDate/venue">
              <span className="font-heading text-headline text-zinc-100">{season.ceremony}</span>
            </WfSetting>
          </div>
          <div className="flex gap-3 font-mono text-display-sm font-light tabular-nums text-zinc-100" aria-hidden="true">
            <span>98d</span>
            <span>:</span>
            <span>04h</span>
            <span>:</span>
            <span>31m</span>
          </div>
        </div>
        <p className="sr-only">98 days until the ceremony</p>
        <div className="mx-auto mt-4 max-w-6xl">
          <WfNote kind="motion">
            CountdownStrip ticks once per minute (not per second); digits roll with a 200ms ease. Static under reduced
            motion.
          </WfNote>
        </div>
      </section>

      {/* SPONSORS */}
      <WfSection eyebrow="Presented with" title="Our sponsors">
        <div className="flex flex-col gap-3 overflow-hidden">
          {[0, 1].map((row) => (
            <div key={row} className="flex gap-3" aria-hidden="true">
              {Array.from({ length: 8 }, (_, i) => (
                <div
                  key={i}
                  className="flex h-14 w-32 shrink-0 items-center justify-center rounded-lg border border-zinc-800 font-mono text-[10px] uppercase text-zinc-600"
                >
                  Logo {row * 8 + i + 1}
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <WfNote kind="motion">
            LogoLoop — <b>2 rows, opposite directions</b>, slow, pause on hover/focus, static grid under reduced motion.
            Row 1 = Presenting + Gold, row 2 = Community.
          </WfNote>
          <WfNote kind="data">
            <code>listSponsors({`{ active: true }`})</code> grouped by package tier (B9). Each logo links out (rel=
            sponsored).
          </WfNote>
        </div>
        <div className="mt-6">
          <WfButton href="/wf/get-involved/sponsors" variant="secondary">
            Become a sponsor
          </WfButton>
        </div>
      </WfSection>

      {/* CONNECTS CROSS-PROMO */}
      <WfSection eyebrow="Also from Denver Spotlight" title="Spotlight Connects">
        <div className="grid items-center gap-6 md:grid-cols-2">
          <WfSlot k="home.connects.image" type="image">
            <WfImage label="Connects night photo" ratio="16/9" />
          </WfSlot>
          <div className="flex flex-col gap-4">
            <WfSlot k="home.connects.body" type="richtext">
              <WfText lines={3} />
            </WfSlot>
            <WfButton href="/wf/events/spotlight-connects" variant="secondary">
              Visit Spotlight Connects
            </WfButton>
          </div>
        </div>
      </WfSection>

      {/* NEWSLETTER */}
      <WfSection narrow>
        <h2 className="font-heading text-title text-zinc-100">Stay in the loop</h2>
        <form className="mt-3 flex flex-col gap-2 sm:flex-row" aria-label="Newsletter signup">
          <label htmlFor="w1-email" className="sr-only">
            Email
          </label>
          <input
            id="w1-email"
            type="email"
            placeholder="you@example.com"
            className="flex-1 rounded-lg border border-zinc-700 bg-black px-3 py-2.5 text-body"
          />
          <WfButton type="submit">Subscribe</WfButton>
        </form>
        <WfNote kind="data" className="mt-3">
          Existing <code>SubscribeForm</code> → <code>/api/subscribe</code> (Turnstile + honeypot, S5).
        </WfNote>
      </WfSection>
    </>
  );
}
