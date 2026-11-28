import type { Metadata } from "next";
import Link from "next/link";
import {
  WfBox,
  WfButton,
  WfField,
  WfNote,
  WfPageTitle,
  WfSection,
  WfSetting,
  WfStepper,
  WfTabs,
} from "@/components/wireframe";
import { ballotRule, categories, nominees, phase, season, verifyChannels } from "../../../_data";
import { one, type SearchParams } from "../../../_util";

export const metadata: Metadata = { title: "W8 Ballot" };

const STEPS = ["Verify", "Categories", "Review"] as const;
const R = season.rules;
const TOTAL = categories.length;

/** Finalists for a category (falls back to sample rows so every step renders). */
function finalistsFor(name: string) {
  const list = nominees.filter((n) => n.category.toLowerCase() === name.toLowerCase());
  return list.length > 0 ? list : nominees.slice(0, 3);
}

export default async function W8Ballot({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const rawStep = one(sp.step, "verify").toLowerCase();
  const currentIdx = rawStep === "categories" ? 1 : rawStep === "review" ? 2 : 0;
  const currentStep = STEPS[currentIdx];

  // Deep links from W3/W7: ?category=<slug>&pick=<nominee> land on that category after verification.
  const deepCat = categories.findIndex((c) => c.slug === one(sp.category));
  const pick = one(sp.pick);
  const catParam = Number.parseInt(one(sp.cat, String(deepCat >= 0 ? deepCat + 1 : 1)), 10);
  const catIdx = Number.isFinite(catParam) ? Math.min(Math.max(catParam, 1), TOTAL) - 1 : 0;
  const category = categories[catIdx];

  const catHref = (i: number) => `/wf/awards/vote?step=categories&cat=${i + 1}`;
  const stepHrefs = ["/wf/awards/vote?step=verify", catHref(catIdx), "/wf/awards/vote?step=review"];

  return (
    <>
      <div className="border-b border-zinc-800 px-6 py-3 md:px-10">
        <WfTabs
          label="Preview step"
          items={STEPS.map((s, idx) => ({
            label: `0${idx + 1} ${s}`,
            href: stepHrefs[idx],
            active: idx === currentIdx,
          }))}
        />
      </div>

      <WfSection narrow>
        <WfPageTitle
          eyebrow={`Official ${season.year} Ballot`}
          title="Community Voting"
          description={
            <>
              Cast your verified ballot for the <WfSetting k="season.name">{season.name}</WfSetting>:{" "}
              <WfSetting k="rules.votesPerCategory/frequency">{ballotRule()}</WfSetting>. Voting is open{" "}
              <WfSetting k="phases.voting">
                {phase("voting").opens} – {phase("voting").closes}
              </WfSetting>
              . <WfSetting k="rules.voterEligibility">{R.voterEligibility}</WfSetting>
            </>
          }
        />

        <div className="mb-8">
          <WfStepper steps={[...STEPS]} current={currentIdx} hrefs={stepHrefs} />
        </div>

        {/* STEP 1: VERIFY VOTER */}
        {currentStep === "Verify" && (
          <div className="flex flex-col gap-6">
            <WfBox label={`Step 1 · Verify (${verifyChannels()})`}>
              <p className="text-body text-zinc-300">
                To keep results fair and bot-free, every voter verifies{" "}
                <WfSetting k="rules.requireEmail/requireSms">{verifyChannels()}</WfSetting>. No passwords; the same
                verification is used if you also nominated (L5).
              </p>

              <div className="mt-6 grid gap-6">
                {R.requireEmail && (
                  <div className="grid gap-3 rounded border border-zinc-800 p-4 sm:grid-cols-[1fr_auto] sm:items-end">
                    <WfField
                      label="Email address"
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="voter@example.com"
                      hint="We'll email a 6-digit code (valid 10 min)."
                      required
                    />
                    <WfButton size="sm" variant="secondary">
                      Send email code
                    </WfButton>
                    <WfField
                      label="Email code"
                      name="email_code"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      placeholder="6-digit code"
                      className="sm:col-span-2"
                    />
                  </div>
                )}
                {R.requireSms && (
                  <div className="grid gap-3 rounded border border-zinc-800 p-4 sm:grid-cols-[1fr_auto] sm:items-end">
                    <WfField
                      label="Mobile phone number"
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="+1 (303) 555-0144"
                      hint="We'll text a 6-digit code. Standard rates apply."
                      required
                    />
                    <WfButton size="sm" variant="secondary">
                      Send SMS code
                    </WfButton>
                    <WfField
                      label="SMS code"
                      name="sms_code"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      placeholder="6-digit code"
                      className="sm:col-span-2"
                    />
                  </div>
                )}
              </div>

              <div className="mt-6 flex justify-end">
                <WfButton href={catHref(catIdx)}>Verify &amp; unlock ballot &rarr;</WfButton>
              </div>
            </WfBox>

            {deepCat >= 0 && (
              <WfNote kind="behaviour" title="Deep link">
                Arrived from a nominee/category page: after verification the stepper opens on{" "}
                <b>{categories[deepCat].name}</b>
                {pick ? <> with that nominee pre-selected</> : null}.
              </WfNote>
            )}
            <WfNote kind="security">
              L5/L6: <code>startVerificationAction</code> / <code>confirmVerificationAction</code> with{" "}
              <code>purpose: &apos;vote&apos;</code>, one per channel. Proofs live in the encrypted{" "}
              <code>ds_verified</code> cookie (30 min). Turnstile on send; codes are rate limited per target.
            </WfNote>
            <WfNote kind="state">
              States per channel: idle → code sent (masked target shown, resend after 30s) → verified ✓ / error
              (&ldquo;Code expired&rdquo;, &ldquo;Too many tries&rdquo;). The unlock button stays disabled until every
              required channel is verified.
            </WfNote>
          </div>
        )}

        {/* STEP 2: CATEGORY STEPPER */}
        {currentStep === "Categories" && (
          <div className="flex flex-col gap-6">
            <nav aria-label="Ballot categories">
              <p className="mb-2 font-mono text-xs uppercase tracking-wider text-zinc-400">
                Category {catIdx + 1} of <WfSetting k="categories.count">{TOTAL}</WfSetting>
              </p>
              <ol className="flex flex-wrap gap-1.5">
                {categories.map((c, i) => (
                  <li key={c.slug}>
                    <Link
                      href={catHref(i)}
                      scroll={false}
                      aria-current={i === catIdx ? "step" : undefined}
                      aria-label={`Category ${i + 1}: ${c.name}`}
                      className={
                        i === catIdx
                          ? "block h-7 min-w-7 rounded-pill border border-zinc-100 bg-zinc-100 px-2 text-center font-mono text-[11px] leading-7 text-zinc-950"
                          : i < catIdx
                            ? "block h-7 min-w-7 rounded-pill border border-zinc-500 px-2 text-center font-mono text-[11px] leading-7 text-zinc-300"
                            : "block h-7 min-w-7 rounded-pill border border-dashed border-zinc-700 px-2 text-center font-mono text-[11px] leading-7 text-zinc-500"
                      }
                    >
                      {i < catIdx ? "✓" : i + 1}
                    </Link>
                  </li>
                ))}
              </ol>
            </nav>

            <WfBox>
              <fieldset>
                <legend className="font-heading text-title text-zinc-100">{category.name}</legend>
                <p className="mt-1 text-body text-zinc-300">{category.blurb}</p>
                <p className="mt-2 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                  Choose <WfSetting k="rules.votesPerCategory">{R.votesPerCategory}</WfSetting> or skip
                </p>

                <div className="mt-4 space-y-2">
                  {finalistsFor(category.name).map((n, i) => {
                    const id = `vote-${category.slug}-${n.slug}`;
                    return (
                      <div
                        key={n.slug}
                        className="flex items-center justify-between gap-3 rounded border border-zinc-800 bg-zinc-900/40 p-3 hover:border-zinc-600"
                      >
                        <span className="flex items-center gap-3">
                          <input
                            id={id}
                            type={R.votesPerCategory > 1 ? "checkbox" : "radio"}
                            name={`vote-${category.slug}`}
                            value={n.slug}
                            defaultChecked={pick ? pick === n.slug : i === 0}
                            className="accent-zinc-200"
                          />
                          <label htmlFor={id} className="cursor-pointer">
                            <span className="block font-medium text-zinc-100">{n.name}</span>
                            <span className="block text-caption text-zinc-500">{n.sub}</span>
                          </label>
                        </span>
                        <Link
                          href={`/wf/awards/nominees/${n.slug}`}
                          className="font-mono text-xs text-zinc-400 underline hover:text-white"
                          aria-label={`${n.name} profile`}
                        >
                          Profile &rarr;
                        </Link>
                      </div>
                    );
                  })}

                  <div className="flex items-center gap-3 rounded border border-dashed border-zinc-800 p-2 text-caption text-zinc-500">
                    <input
                      id={`vote-${category.slug}-skip`}
                      type="radio"
                      name={`vote-${category.slug}`}
                      value=""
                      className="accent-zinc-500"
                    />
                    <label htmlFor={`vote-${category.slug}-skip`} className="cursor-pointer">
                      Skip this category
                    </label>
                  </div>
                </div>
              </fieldset>
            </WfBox>

            <div className="flex justify-between">
              <WfButton
                href={catIdx === 0 ? "/wf/awards/vote?step=verify" : catHref(catIdx - 1)}
                variant="secondary"
              >
                &larr; {catIdx === 0 ? "Back" : "Previous category"}
              </WfButton>
              <WfButton href={catIdx === TOTAL - 1 ? "/wf/awards/vote?step=review" : catHref(catIdx + 1)}>
                {catIdx === TOTAL - 1 ? "Review ballot" : "Next category"} &rarr;
              </WfButton>
            </div>

            <WfNote kind="behaviour">
              One category per screen (&ldquo;Category n of N&rdquo;). Picks are held client-side until submit; the dot
              strip lets voters jump back. N = number of <b>open</b> categories this season (B4), never a fixed count.
            </WfNote>
          </div>
        )}

        {/* STEP 3: REVIEW BALLOT */}
        {currentStep === "Review" && (
          <div className="flex flex-col gap-6">
            <WfBox label="Step 3 · Review & submit">
              <p className="text-body text-zinc-300">
                Check your picks. Once submitted, a ballot can&rsquo;t be changed
                {R.frequency === "daily" ? " until tomorrow" : ""}.
              </p>

              <div className="mt-6 divide-y divide-zinc-800">
                {categories.map((c, i) => (
                  <div key={c.slug} className="flex items-center justify-between py-3">
                    <div>
                      <p className="font-mono text-xs uppercase text-zinc-400">{c.name}</p>
                      <p className="mt-0.5 font-heading text-title text-zinc-100">
                        {i === TOTAL - 1 ? "— skipped —" : finalistsFor(c.name)[0].name}
                      </p>
                    </div>
                    <Link
                      href={catHref(i)}
                      className="font-mono text-xs text-zinc-500 underline hover:text-white"
                      aria-label={`Change ${c.name}`}
                    >
                      Change
                    </Link>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex items-start gap-3 rounded border border-zinc-800 bg-zinc-900/60 p-4">
                <input id="vote-certify" type="checkbox" required className="mt-1 accent-zinc-200" />
                <label htmlFor="vote-certify" className="cursor-pointer text-caption text-zinc-300">
                  I&rsquo;m casting my own ballot and agree to the{" "}
                  <Link href="/wf/legal/voting-rules" className="underline">
                    voting rules
                  </Link>
                  .
                </label>
              </div>

              <div className="mt-6 flex justify-between">
                <WfButton href={catHref(TOTAL - 1)} variant="secondary">
                  &larr; Back
                </WfButton>
                <WfButton href="/wf/awards/vote/done">Submit ballot &rarr;</WfButton>
              </div>
            </WfBox>

            <WfNote kind="security">
              Submit runs the guard chain (L9): Turnstile → verified identity (<code>ds_verified</code>, purpose{" "}
              <code>vote</code>) → voting window → rate limit → <code>cast_ballot</code> (0010, unique per season +
              category + participant). IP hash is a soft signal only.
            </WfNote>
            <WfNote kind="state">
              Errors: &ldquo;Voting is closed&rdquo;, &ldquo;You&rsquo;ve already voted in X&rdquo; (per-category
              uniqueness), &ldquo;Verification expired — verify again&rdquo; (returns to step 1, picks kept).
            </WfNote>
          </div>
        )}
      </WfSection>
    </>
  );
}
