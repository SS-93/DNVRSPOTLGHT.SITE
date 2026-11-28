import type { Metadata } from "next";
import Link from "next/link";
import {
  WfBox,
  WfButton,
  WfField,
  WfImage,
  WfNote,
  WfPageTitle,
  WfSection,
  WfSetting,
  WfStepper,
  WfTabs,
} from "@/components/wireframe";
import { org } from "@/config/organization";
import { categories, phase, season, verifyChannels } from "../../../_data";
import { SAMPLE } from "../../../_nav";
import { one, type SearchParams } from "../../../_util";

export const metadata: Metadata = { title: "W4 Nominate" };

const STEPS = ["Verify", "Profile", "Categories", "Samples", "Review", "Done"] as const;
const R = season.rules;

const STEP_MAP: Record<string, number> = {
  verify: 0,
  profile: 1,
  categories: 2,
  samples: 3,
  review: 4,
  done: 5,
};

export default async function W4Nominate({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const rawStep = one(sp.step, "verify").toLowerCase();
  const currentIdx = STEP_MAP[rawStep] ?? 0;
  const currentStep = STEPS[currentIdx];
  // Deep link from W3 ("Nominate in this category") pre-ticks that category.
  const preselected = categories.find((c) => c.slug === one(sp.category))?.slug;
  const sampleChoice = preselected ? [preselected] : categories.slice(0, 2).map((c) => c.slug);

  const stepHrefs = STEPS.map((s) => `/wf/awards/nominate?step=${s.toLowerCase()}`);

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
        <Link
          href="/wf/awards/start"
          className="mb-6 inline-block font-mono text-[11px] uppercase tracking-wider text-zinc-400 hover:text-white"
        >
          &larr; Change path
        </Link>
        <WfPageTitle
          eyebrow={`${season.year} Season Submissions · Path B`}
          title="Artist &amp; Creator Nomination"
          description={
            <>
              {R.selfNominationOnly ? "Self-nominate" : "Nominate"} for the{" "}
              <WfSetting k="season.name">{season.name}</WfSetting>. Takes about 5 minutes. Enter up to{" "}
              <WfSetting k="rules.maxCategoriesPerNomination">{R.maxCategoriesPerNomination} categories</WfSetting>.
              Nominations close <WfSetting k="phases.nominations.closes">{phase("nominations").closes}</WfSetting>.
            </>
          }
        />

        {/* STEPPER */}
        <div className="mb-8">
          <WfStepper steps={[...STEPS]} current={currentIdx} hrefs={stepHrefs} />
        </div>

        {/* STEP 1: VERIFY */}
        {currentStep === "Verify" && (
          <div className="flex flex-col gap-6">
            <WfBox label={`Step 1 · Verify (${verifyChannels()})`}>
              <p className="text-body text-zinc-300">
                To keep out bots and duplicate entries, everyone submitting verifies{" "}
                <WfSetting k="rules.requireEmail/requireSms">{verifyChannels()}</WfSetting> before submitting. No
                passwords.
              </p>

              <div className="mt-6 grid gap-6">
                {R.requireEmail && (
                  <div className="grid gap-3 rounded border border-zinc-800 p-4 sm:grid-cols-[1fr_auto] sm:items-end">
                    <WfField
                      label="Email address"
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="artist@example.com"
                      hint="We'll email a 6-digit code. Your status link goes here too."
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
                      label="Mobile phone"
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="+1 (303) 555-0192"
                      hint="We'll text a 6-digit code."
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
                <WfButton href="/wf/awards/nominate?step=profile">Continue to Profile &rarr;</WfButton>
              </div>
            </WfBox>

            <WfNote kind="security">
              Uses <code>lib/actions/verification.ts</code> (<code>startVerificationAction</code> &amp;{" "}
              <code>confirmVerificationAction</code>, <code>purpose: &apos;nominate&apos;</code>, one call per
              channel). Proofs are kept in the encrypted HTTP-only <code>ds_verified</code> cookie (AES-256-GCM, 30
              min).
            </WfNote>
          </div>
        )}

        {/* STEP 2: PROFILE */}
        {currentStep === "Profile" && (
          <div className="flex flex-col gap-6">
            <WfBox label="Step 2 · Candidate Profile">
              <p className="text-body text-zinc-300">
                This is how the nominee appears in the directory and on ballots if selected as a finalist. Nominating yourself or someone else, it&rsquo;s the same form.
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <WfField
                  label="Artist / Stage / Organization Name"
                  name="display_name"
                  placeholder="e.g. Marcus Delray or Velvet Room"
                  required
                />
                <WfField
                  label="Legal Contact Name"
                  name="contact_name"
                  autoComplete="name"
                  placeholder="e.g. Marcus Washington"
                  hint="Internal only; not displayed publicly."
                  required
                />
                <WfField
                  label="Neighborhood / City"
                  name="location"
                  placeholder="e.g. Five Points, Denver"
                  hint={`Eligibility: ${R.eligibility}`}
                  required
                />
                <WfField
                  label="Primary Web / Social Link"
                  name="primary_url"
                  type="url"
                  placeholder="https://instagram.com/yourhandle"
                  required
                />
              </div>

              <div className="mt-4">
                <WfField
                  as="textarea"
                  label="Artist Statement / Bio"
                  name="bio"
                  placeholder="Tell Denver and the committee about your work and creative journey over the past year (max 1,000 chars)."
                  required
                />
              </div>

              <div className="mt-4">
                <WfField label="Profile photo" name="photo" type="file" hint="JPEG/PNG/WEBP. Shown if selected as a finalist." />
              </div>

              <div className="mt-6 flex justify-between">
                <WfButton href="/wf/awards/nominate?step=verify" variant="secondary">
                  &larr; Back
                </WfButton>
                <WfButton href="/wf/awards/nominate?step=categories">Continue to Categories &rarr;</WfButton>
              </div>
            </WfBox>
            <WfNote kind="cms">
              Eligibility hint is <code>rules.eligibility</code> (B4), not hardcoded.
            </WfNote>
          </div>
        )}

        {/* STEP 3: CATEGORIES */}
        {currentStep === "Categories" && (
          <div className="flex flex-col gap-6">
            <WfBox label={`Step 3 · Categories (max ${R.maxCategoriesPerNomination})`}>
              <fieldset>
                <legend className="text-body text-zinc-300">
                  Select between 1 and{" "}
                  <WfSetting k="rules.maxCategoriesPerNomination">{R.maxCategoriesPerNomination}</WfSetting> of the{" "}
                  <WfSetting k="categories.count">{categories.length}</WfSetting> categories that best represent your
                  work this season.
                </legend>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {categories.map((c) => {
                    const id = `nom-cat-${c.slug}`;
                    return (
                      <div
                        key={c.slug}
                        className="flex items-start gap-3 rounded border border-zinc-800 bg-zinc-900/50 p-3 hover:border-zinc-600"
                      >
                        <input
                          id={id}
                          type="checkbox"
                          name="categories"
                          value={c.slug}
                          defaultChecked={sampleChoice.includes(c.slug)}
                          className="mt-1 accent-zinc-200"
                        />
                        <label htmlFor={id} className="cursor-pointer">
                          <span className="block font-heading text-title text-zinc-100">{c.name}</span>
                          <span className="block text-caption text-zinc-400">{c.blurb}</span>
                        </label>
                      </div>
                    );
                  })}
                </div>
              </fieldset>

              <div className="mt-6 flex justify-between">
                <WfButton href="/wf/awards/nominate?step=profile" variant="secondary">
                  &larr; Back
                </WfButton>
                <WfButton href="/wf/awards/nominate?step=samples">Continue to Samples &rarr;</WfButton>
              </div>
            </WfBox>

            <WfNote kind="behaviour">
              Once <code>rules.maxCategoriesPerNomination</code> boxes are ticked, the rest disable with a polite
              live message (&ldquo;You&rsquo;ve picked the maximum&rdquo;). Server re-checks the limit. Only{" "}
              <b>open</b> categories (B4) are listed.
            </WfNote>
          </div>
        )}

        {/* STEP 4: SAMPLES */}
        {currentStep === "Samples" && (
          <div className="flex flex-col gap-6">
            <WfBox label="Step 4 · Work samples">
              <p className="text-body text-zinc-300">
                Add up to <WfSetting k="rules.maxLinks">{R.maxLinks} links</WfSetting> and up to{" "}
                <WfSetting k="rules.maxImages">{R.maxImages} images</WfSetting> showing your work from{" "}
                <WfSetting k="season.eligibilityYear">{season.eligibilityYear}</WfSetting> (L12).
              </p>

              <div className="mt-6 flex flex-col gap-3">
                {Array.from({ length: R.maxLinks }, (_, i) => (
                  <WfField
                    key={i}
                    label={`Sample link ${i + 1}${i === 0 ? " (music / video / press / portfolio)" : " (optional)"}`}
                    name={`sample_url_${i + 1}`}
                    type="url"
                    placeholder={i === 0 ? "https://open.spotify.com/album/..." : "https://..."}
                    required={i === 0}
                  />
                ))}
              </div>

              <div className="mt-6">
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-zinc-400">
                  Supporting images (up to {R.maxImages} · JPEG, PNG, WEBP &le; {R.maxImageMb}MB)
                </p>
                <div className="mt-2 grid gap-4 sm:grid-cols-3">
                  {Array.from({ length: R.maxImages }, (_, i) =>
                    i === 0 ? (
                      <div
                        key={i}
                        className="flex flex-col items-center justify-center rounded border border-dashed border-zinc-700 bg-zinc-900/40 p-4 text-center"
                      >
                        <WfImage label="Image 1" ratio="1/1" className="mb-2 w-full" />
                        <span className="font-mono text-[10px] text-zinc-400">marcus_live_01.jpg</span>
                      </div>
                    ) : (
                      <label
                        key={i}
                        htmlFor={`nom-image-${i + 1}`}
                        className="flex cursor-pointer flex-col items-center justify-center rounded border border-dashed border-zinc-700 bg-zinc-900/40 p-4 text-center font-mono text-xs text-zinc-400"
                      >
                        + Add image {i + 1}
                        <input id={`nom-image-${i + 1}`} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" />
                      </label>
                    ),
                  )}
                </div>
              </div>

              <div className="mt-6 flex justify-between">
                <WfButton href="/wf/awards/nominate?step=categories" variant="secondary">
                  &larr; Back
                </WfButton>
                <WfButton href="/wf/awards/nominate?step=review">Continue to Review &rarr;</WfButton>
              </div>
            </WfBox>

            <WfNote kind="security">
              Images upload to the private <code>nominee-uploads</code> bucket (migration 0004) via signed upload
              URLs, path-prefixed by <code>org_id</code> (S2). Staff review them through short-lived signed URLs; they
              are never public until approved. Per-bucket MIME + size limits enforced in storage.
            </WfNote>
          </div>
        )}

        {/* STEP 5: REVIEW */}
        {currentStep === "Review" && (
          <div className="flex flex-col gap-6">
            <WfBox label="Step 5 · Review & consent">
              <div className="flex flex-col gap-4 divide-y divide-zinc-800 text-body">
                <div className="pt-2">
                  <span className="font-mono text-xs uppercase text-zinc-500">Profile</span>
                  <p className="mt-1 font-heading text-title text-zinc-100">Marcus Delray</p>
                  <p className="text-caption text-zinc-400">
                    Five Points, Denver · m•••@example.com · +1 •••-•••-0192
                  </p>
                </div>
                <div className="pt-3">
                  <span className="font-mono text-xs uppercase text-zinc-500">Selected categories</span>
                  <ul className="mt-1 list-disc pl-5 text-zinc-300">
                    {categories
                      .filter((c) => sampleChoice.includes(c.slug))
                      .map((c) => (
                        <li key={c.slug}>{c.name}</li>
                      ))}
                  </ul>
                </div>
                <div className="pt-3">
                  <span className="font-mono text-xs uppercase text-zinc-500">Work samples</span>
                  <p className="mt-1 text-caption text-zinc-400">1 link · 1 image attached</p>
                </div>
              </div>

              <div className="mt-6 flex items-start gap-3 rounded border border-zinc-800 bg-zinc-900/60 p-4">
                <input id="nom-consent" type="checkbox" required className="mt-1 accent-zinc-200" />
                <label htmlFor="nom-consent" className="cursor-pointer text-caption text-zinc-300">
                  I confirm I&rsquo;m {R.selfNominationOnly ? "nominating myself" : "authorised to submit this nomination"}
                  , that the submitted work was released or performed in{" "}
                  <WfSetting k="season.eligibilityYear">{season.eligibilityYear}</WfSetting>, that I meet the
                  eligibility rule (<WfSetting k="rules.eligibility">{R.eligibility}</WfSetting>), and that I agree to
                  the{" "}
                  <Link href="/wf/legal/voting-rules" className="underline">
                    official rules
                  </Link>
                  .
                </label>
              </div>

              <div className="mt-6 flex justify-between">
                <WfButton href="/wf/awards/nominate?step=samples" variant="secondary">
                  &larr; Back
                </WfButton>
                <WfButton href="/wf/awards/nominate?step=done">Submit Nomination &rarr;</WfButton>
              </div>
            </WfBox>
            <WfNote kind="data">
              Submit → <code>submitNomination</code> (Middleware, Phase 2.M) → RPC <code>submit_nomination</code> +{" "}
              <code>mint_status_token</code> (0008). Turnstile + honeypot <code>company_website</code>.
            </WfNote>
          </div>
        )}

        {/* STEP 6: DONE */}
        {currentStep === "Done" && (
          <div className="flex flex-col gap-6">
            <WfBox label="Submission received" className="py-10 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-zinc-400 bg-zinc-900 text-2xl text-zinc-100">
                ✓
              </div>
              <h2 className="mt-4 font-impact text-display-sm uppercase text-zinc-100">
                Your nomination will be reviewed
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-body text-zinc-400">
                Thanks for submitting. The {season.name} committee reviews every nomination during{" "}
                <WfSetting k="phases.review">
                  {phase("review").opens} – {phase("review").closes}
                </WfSetting>
                . Being reviewed doesn&rsquo;t mean you&rsquo;ve been selected yet. We&rsquo;ve emailed you a
                confirmation with your private status link.
              </p>

              <div className="mx-auto mt-6 max-w-md rounded-card border border-zinc-700 bg-zinc-900 p-4 text-left">
                <span className="font-mono text-[10px] uppercase text-zinc-500">Your private status link</span>
                <p className="mt-1 truncate font-mono text-xs text-zinc-300">
                  https://{org.domain}/lobby/status/{SAMPLE.token}
                </p>
                <p className="mt-2 text-caption text-zinc-400">
                  Keep this link private. It shows where your nomination is in review and any notes from the team.
                </p>
                <div className="mt-4">
                  <WfButton href={`/wf/lobby/status/${SAMPLE.token}`} size="sm" className="w-full">
                    View my status &rarr;
                  </WfButton>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <WfButton href="/wf/awards" variant="secondary">
                  Back to Awards Hub
                </WfButton>
                <Link
                  href="/wf/lobby"
                  className="inline-flex items-center font-mono text-xs uppercase tracking-wider text-zinc-400 hover:text-white"
                >
                  Lost your link? Recover it in the Lobby &rarr;
                </Link>
              </div>
            </WfBox>

            <WfNote kind="security">
              L7: the status token is minted on submission; only its HMAC hash is stored (<code>status_tokens</code>).
              Lost links are re-sent only to the verified email address.
            </WfNote>
            <WfNote kind="behaviour" title="Open question">
              Profile edits via the status link? The 0008 contract has no edit-via-token RPC, so this screen makes no
              promise about editing. Needs a backend RPC (and a founder yes) before W5 offers it.
            </WfNote>
          </div>
        )}
      </WfSection>
    </>
  );
}
