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
import { categories, phase, season } from "../../../_data";
import { one, type SearchParams } from "../../../_util";

export const metadata: Metadata = { title: "W4c Submit a Category" };

const STEPS = ["Verify", "Category", "Review", "Done"] as const;
const STEP_MAP: Record<string, number> = { verify: 0, category: 1, review: 2, done: 3 };
const href = (s: string) => `/wf/awards/suggest?step=${s.toLowerCase()}`;

const DISCIPLINES = ["Music", "Visual art", "Film & video", "Dance & movement", "Nightlife", "Community", "Business", "Other"];

/**
 * W4c: Path A of the funnel. A lightweight, email-verified form for proposing
 * a new award category. Suggestions land in a Backstage review queue; they
 * don't create categories automatically (B4 stays the source of truth).
 */
export default async function W4cSuggestCategory({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const idx = STEP_MAP[one(sp.step, "verify").toLowerCase()] ?? 0;
  const step = STEPS[idx];

  return (
    <>
      <div className="border-b border-zinc-800 px-6 py-3 md:px-10">
        <WfTabs
          label="Preview step"
          items={STEPS.map((s, i) => ({ label: `0${i + 1} ${s}`, href: href(s), active: i === idx }))}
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
          eyebrow={`${season.name} · Path A`}
          title="Submit a Category"
          description={
            <>
              Tell us what the show should honor. About 2 minutes. Suggestions close with nominations on{" "}
              <WfSetting k="phases.nominations.closes">{phase("nominations").closes}</WfSetting>.
            </>
          }
        />

        <div className="mb-8">
          <WfStepper steps={[...STEPS]} current={idx} hrefs={STEPS.map(href)} />
        </div>

        {step === "Verify" && (
          <div className="flex flex-col gap-6">
            <WfBox label="Step 1 · Verify your email">
              <p className="text-body text-zinc-300">
                One quick code so we can reply and keep out bots. No account, no password.
              </p>
              <div className="mt-6 grid gap-3 rounded border border-zinc-800 p-4 sm:grid-cols-[1fr_auto] sm:items-end">
                <WfField label="Your name" name="sug_name" autoComplete="name" required className="sm:col-span-2" />
                <WfField
                  label="Email address"
                  name="sug_email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  hint="We'll email a 6-digit code, then a receipt of your suggestion."
                  required
                />
                <WfButton size="sm" variant="secondary">
                  Send code
                </WfButton>
                <WfField
                  label="Email code"
                  name="sug_code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="6-digit code"
                  className="sm:col-span-2"
                />
              </div>
              <div className="mt-6 flex justify-end">
                <WfButton href={href("category")}>Continue &rarr;</WfButton>
              </div>
            </WfBox>
            <WfNote kind="security">
              Same verification actions as W4 (<code>purpose: &apos;suggest&apos;</code>), email channel only. Turnstile +
              honeypot <code>company_website</code>; 3 suggestions per verified email per season.
            </WfNote>
          </div>
        )}

        {step === "Category" && (
          <div className="flex flex-col gap-6">
            <WfBox label="Step 2 · Your category">
              <div className="grid gap-4">
                <WfField
                  label="Category name"
                  name="sug_title"
                  placeholder="e.g. Best Music Video"
                  hint="Short and specific. The committee may refine the wording."
                  required
                />
                <WfField
                  label="Discipline"
                  name="sug_discipline"
                  as="select"
                  options={DISCIPLINES}
                  required
                />
                <WfField
                  as="textarea"
                  label="What it honors & why Denver needs it"
                  name="sug_why"
                  placeholder="Who would be eligible, what makes someone stand out, and why the current categories miss it (max 600 chars)."
                  required
                />
                <WfField
                  label="A great first nominee (optional)"
                  name="sug_example"
                  placeholder="Name, link or handle"
                  hint="Optional. This isn't a nomination; nominate separately via Path B."
                />
              </div>

              <div className="mt-6 rounded border border-dashed border-zinc-700 p-4">
                <span className="font-mono text-[10px] uppercase text-zinc-500">Already on the ballot</span>
                <p className="mt-2 text-caption text-zinc-400">
                  {categories.map((c) => c.name).join(" · ")}
                </p>
              </div>

              <div className="mt-6 flex justify-between">
                <WfButton href={href("verify")} variant="secondary">
                  &larr; Back
                </WfButton>
                <WfButton href={href("review")}>Review &rarr;</WfButton>
              </div>
            </WfBox>
            <WfNote kind="behaviour">
              Typing a name close to an existing category shows a soft hint (&ldquo;Similar to Breakout Act, still
              submit?&rdquo;). It never blocks.
            </WfNote>
          </div>
        )}

        {step === "Review" && (
          <div className="flex flex-col gap-6">
            <WfBox label="Step 3 · Review">
              <div className="flex flex-col gap-4 divide-y divide-zinc-800 text-body">
                <div className="pt-2">
                  <span className="font-mono text-xs uppercase text-zinc-500">Category</span>
                  <p className="mt-1 font-heading text-title text-zinc-100">Best Music Video</p>
                  <p className="text-caption text-zinc-400">Film &amp; video</p>
                </div>
                <div className="pt-3">
                  <span className="font-mono text-xs uppercase text-zinc-500">Why</span>
                  <p className="mt-1 text-caption text-zinc-300">
                    Denver directors and artists are making ambitious videos on tiny budgets, and nothing on the
                    ballot recognises the visual side of a release.
                  </p>
                </div>
                <div className="pt-3">
                  <span className="font-mono text-xs uppercase text-zinc-500">From</span>
                  <p className="mt-1 text-caption text-zinc-400">Jordan Reyes · j•••@example.com (verified)</p>
                </div>
              </div>
              <div className="mt-6 flex items-start gap-3 rounded border border-zinc-800 bg-zinc-900/60 p-4">
                <input id="sug-consent" type="checkbox" required className="mt-1 accent-zinc-200" />
                <label htmlFor="sug-consent" className="cursor-pointer text-caption text-zinc-300">
                  I understand suggestions are reviewed by the committee and may be edited, merged or held for a
                  future season.
                </label>
              </div>
              <div className="mt-6 flex justify-between">
                <WfButton href={href("category")} variant="secondary">
                  &larr; Back
                </WfButton>
                <WfButton href={href("done")}>Submit suggestion &rarr;</WfButton>
              </div>
            </WfBox>
            <WfNote kind="data">
              Submit → <code>submitCategorySuggestion</code> (new, Middleware) → <code>category_suggestions</code> table
              (new migration). Team copy to <code>dnvrspotlight@gmail.com</code> plus a receipt that echoes the
              submission to the verified email.
            </WfNote>
          </div>
        )}

        {step === "Done" && (
          <div className="flex flex-col gap-6">
            <WfBox label="Suggestion received" className="py-10 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-zinc-400 bg-zinc-900 text-2xl text-zinc-100">
                ✓
              </div>
              <h2 className="mt-4 font-impact text-display-sm uppercase text-zinc-100">Thanks, it&rsquo;s with the committee</h2>
              <p className="mx-auto mt-2 max-w-lg text-body text-zinc-400">
                We&rsquo;ve emailed you a copy. If your category makes the {season.name} ballot, you&rsquo;ll hear from us
                before voting opens.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <WfButton href="/wf/awards/nominate">Now nominate someone &rarr;</WfButton>
                <WfButton href="/wf/awards/start" variant="secondary">
                  Back to the paths
                </WfButton>
              </div>
            </WfBox>
            <WfNote kind="cms">
              Backstage gets a &ldquo;Category suggestions&rdquo; queue (B4 tab): approve → creates a draft category;
              merge; or hold for next season. Each decision is written to the audit log.
            </WfNote>
          </div>
        )}
      </WfSection>
    </>
  );
}
