import type { Metadata } from "next";
import Link from "next/link";
import { WfBox, WfButton, WfNote, WfPageTitle, WfSection, WfSetting } from "@/components/wireframe";
import { categories, phase, season } from "../../../_data";

export const metadata: Metadata = { title: "W2a Choose your path" };

const R = season.rules;

/**
 * W2a: the funnel's first fork. Final home: the homepage Awards hero
 * (components/awards/PathChooser) right after the arrival intro zooms in.
 * Two equal cards side by side, a full-width Perform card below.
 */
export default function W2aChooseYourPath() {
  return (
    <>
      <WfSection>
        <WfPageTitle
          eyebrow={season.name}
          title="How do you want to take part?"
          description={
            <>
              Two ways into the Awards, plus the stage. Nominations close{" "}
              <WfSetting k="phases.nominations.closes">{phase("nominations").closes}</WfSetting>.
            </>
          }
        />

        <div className="grid gap-6 md:grid-cols-2">
          {/* LEFT · Submit a Category */}
          <WfBox label="Left · Path A" className="flex flex-col">
            <span className="font-mono text-xs text-zinc-500">01 · Categories</span>
            <h2 className="mt-2 font-impact text-display-sm uppercase text-zinc-100">Submit a Category</h2>
            <p className="mt-3 flex-1 text-body text-zinc-300">
              Think the show is missing an award? Propose a category for the {season.name}: what it honors, why
              Denver needs it, and who would be a great first nominee.
            </p>
            <ul className="mt-4 list-disc pl-5 text-caption text-zinc-400">
              <li>Takes about 2 minutes</li>
              <li>Email verification only (no SMS)</li>
              <li>The committee reviews every suggestion</li>
            </ul>
            <div className="mt-6 border-t border-zinc-800 pt-4">
              <WfButton href="/wf/awards/suggest" className="w-full justify-center">
                Suggest a category &rarr;
              </WfButton>
            </div>
          </WfBox>

          {/* RIGHT · Nominate */}
          <WfBox label="Right · Path B" className="flex flex-col">
            <span className="font-mono text-xs text-zinc-500">02 · Nominations</span>
            <h2 className="mt-2 font-impact text-display-sm uppercase text-zinc-100">Nominate</h2>
            <p className="mt-3 flex-1 text-body text-zinc-300">
              Yourself, your band, your venue, or someone you admire. Every nomination goes through the same
              review. Pick up to{" "}
              <WfSetting k="rules.maxCategoriesPerNomination">{R.maxCategoriesPerNomination}</WfSetting> of{" "}
              <WfSetting k="categories.count">{categories.length} categories</WfSetting>.
            </p>
            <ul className="mt-4 list-disc pl-5 text-caption text-zinc-400">
              <li>Takes about 5 minutes</li>
              <li>Verify, profile, categories, samples, review</li>
              <li>You get a private status link</li>
            </ul>
            <div className="mt-6 flex flex-col gap-2 border-t border-zinc-800 pt-4">
              <WfButton href="/wf/awards/nominate" className="w-full justify-center">
                Start a nomination &rarr;
              </WfButton>
              <Link
                href="/wf/awards/categories"
                className="text-center font-mono text-[11px] uppercase tracking-wider text-zinc-400 underline hover:text-white"
              >
                Browse the categories first
              </Link>
            </div>
          </WfBox>

          {/* BELOW · Perform */}
          <WfBox label="Below · Path C" className="md:col-span-2">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <span className="font-mono text-xs text-zinc-500">03 · On stage</span>
                <h2 className="mt-2 font-heading text-headline text-zinc-100">Submit to Perform</h2>
                <p className="mt-2 max-w-2xl text-body text-zinc-300">
                  Want to play the ceremony on{" "}
                  <WfSetting k="season.ceremonyDate">{season.ceremonyDate}</WfSetting>? Performers apply through
                  a separate flow: your act, links, set and availability.
                </p>
              </div>
              <WfButton href="/wf/get-involved/perform" variant="secondary" className="shrink-0">
                Apply to perform &rarr;
              </WfButton>
            </div>
          </WfBox>
        </div>
      </WfSection>

      <WfSection narrow>
        <div className="flex flex-col gap-3">
          <WfNote kind="motion">
            Final placement: the homepage Awards hero. Visitors land here straight from the arrival intro (the
            chrome rings collapse, then Enter zooms and blurs into the hero). Cards rise in after the title.
          </WfNote>
          <WfNote kind="behaviour">
            Nominate makes no distinction between nominating yourself and nominating someone else (founder,
            2026-11-28). B4 toggle <code>rules.selfNominationOnly</code> = off.
          </WfNote>
          <WfNote kind="state">
            Before nominations open, Paths A and B show &ldquo;Opens soon&rdquo; and jump to the email signup. Path C
            (Perform) is always open: it reuses the live performer inquiry route (team email plus receipt).
          </WfNote>
        </div>
      </WfSection>
    </>
  );
}
