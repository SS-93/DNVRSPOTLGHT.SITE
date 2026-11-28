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
import { season } from "../../../_data";
import { one, type SearchParams } from "../../../_util";

export const metadata: Metadata = { title: "W16 Submit to Perform" };

const STEPS = ["Act", "Media", "Availability", "Review", "Done"] as const;
const STEP_MAP: Record<string, number> = { act: 0, media: 1, availability: 2, review: 3, done: 4 };
const href = (s: string) => `/wf/get-involved/perform?step=${s.toLowerCase()}`;

const ACT_TYPES = ["Solo artist", "Band", "DJ", "Dance / movement", "Spoken word", "Other"];
const SET_LENGTHS = ["5 min", "10 min", "15 min", "20+ min"];

/**
 * W16: Path C of the funnel. A performer application for the ceremony, kept
 * separate from nominations (different review, different team). Posts through
 * the live inquiry route (interest_type "performer").
 */
export default async function W16SubmitToPerform({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const idx = STEP_MAP[one(sp.step, "act").toLowerCase()] ?? 0;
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
          eyebrow={`${season.name} · Path C`}
          title="Submit to Perform"
          description={
            <>
              Play the ceremony on <WfSetting k="season.ceremonyDate">{season.ceremonyDate}</WfSetting> at{" "}
              <WfSetting k="season.venue">{season.venue}</WfSetting>. About 4 minutes. This is separate from
              nominations: you can do both.
            </>
          }
        />

        <div className="mb-8">
          <WfStepper steps={[...STEPS]} current={idx} hrefs={STEPS.map(href)} />
        </div>

        {step === "Act" && (
          <div className="flex flex-col gap-6">
            <WfBox label="Step 1 · Your act">
              <div className="grid gap-4 sm:grid-cols-2">
                <WfField label="Act / stage name" name="pf_act" placeholder="e.g. Velvet Static" required />
                <WfField label="Act type" name="pf_type" as="select" options={ACT_TYPES} required />
                <WfField label="Genre / style" name="pf_genre" placeholder="e.g. Neo-soul, house" required />
                <WfField label="Number of performers" name="pf_size" type="number" placeholder="1" required />
                <WfField label="Contact name" name="pf_contact" autoComplete="name" required />
                <WfField label="Contact email" name="pf_email" type="email" autoComplete="email" required />
                <WfField label="Phone" name="pf_phone" type="tel" autoComplete="tel" className="sm:col-span-2" />
              </div>
              <div className="mt-6 flex justify-end">
                <WfButton href={href("media")}>Continue &rarr;</WfButton>
              </div>
            </WfBox>
          </div>
        )}

        {step === "Media" && (
          <div className="flex flex-col gap-6">
            <WfBox label="Step 2 · Show us the set">
              <div className="grid gap-4">
                <WfField
                  label="Live performance video"
                  name="pf_video"
                  type="url"
                  placeholder="https://youtube.com/..."
                  hint="A live clip beats a studio track."
                  required
                />
                <WfField label="Music / streaming link" name="pf_music" type="url" placeholder="https://open.spotify.com/..." />
                <WfField label="Instagram / website" name="pf_social" type="url" placeholder="https://instagram.com/..." />
                <WfField
                  as="textarea"
                  label="Pitch: what would you perform?"
                  name="pf_pitch"
                  placeholder="The moment you'd bring to the ceremony (max 600 chars)."
                  required
                />
              </div>
              <div className="mt-6 flex justify-between">
                <WfButton href={href("act")} variant="secondary">
                  &larr; Back
                </WfButton>
                <WfButton href={href("availability")}>Continue &rarr;</WfButton>
              </div>
            </WfBox>
          </div>
        )}

        {step === "Availability" && (
          <div className="flex flex-col gap-6">
            <WfBox label="Step 3 · Availability & tech">
              <fieldset>
                <legend className="text-body text-zinc-300">
                  Are you available on <WfSetting k="season.ceremonyDate">{season.ceremonyDate}</WfSetting> (call
                  time from 4pm)?
                </legend>
                <div className="mt-3 flex flex-wrap gap-4 text-body text-zinc-300">
                  {["Yes", "Maybe, need details", "No"].map((o) => (
                    <label key={o} className="flex cursor-pointer items-center gap-2">
                      <input type="radio" name="pf_available" className="accent-zinc-200" defaultChecked={o === "Yes"} />
                      {o}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <WfField label="Ideal set length" name="pf_set" as="select" options={SET_LENGTHS} required />
                <WfField label="Fee expectation" name="pf_fee" placeholder="e.g. Open / $250" hint="Helps us plan. Not a contract." />
                <WfField
                  as="textarea"
                  label="Tech needs"
                  name="pf_tech"
                  placeholder="Inputs, backline, DJ setup, stage size…"
                  className="sm:col-span-2"
                />
              </div>
              <div className="mt-6 flex justify-between">
                <WfButton href={href("media")} variant="secondary">
                  &larr; Back
                </WfButton>
                <WfButton href={href("review")}>Review &rarr;</WfButton>
              </div>
            </WfBox>
          </div>
        )}

        {step === "Review" && (
          <div className="flex flex-col gap-6">
            <WfBox label="Step 4 · Review">
              <div className="flex flex-col gap-4 divide-y divide-zinc-800 text-body">
                <div className="pt-2">
                  <span className="font-mono text-xs uppercase text-zinc-500">Act</span>
                  <p className="mt-1 font-heading text-title text-zinc-100">Velvet Static</p>
                  <p className="text-caption text-zinc-400">Band · Neo-soul · 4 performers</p>
                </div>
                <div className="pt-3">
                  <span className="font-mono text-xs uppercase text-zinc-500">Media</span>
                  <p className="mt-1 text-caption text-zinc-400">1 live video · 1 music link · pitch attached</p>
                </div>
                <div className="pt-3">
                  <span className="font-mono text-xs uppercase text-zinc-500">Availability</span>
                  <p className="mt-1 text-caption text-zinc-400">Yes · 10 min set · 6 inputs, full backline</p>
                </div>
              </div>
              <div className="mt-6 flex justify-between">
                <WfButton href={href("availability")} variant="secondary">
                  &larr; Back
                </WfButton>
                <WfButton href={href("done")}>Submit application &rarr;</WfButton>
              </div>
            </WfBox>
            <WfNote kind="data">
              Posts to the live <code>/api/inquiries</code> route with <code>interest_type: &quot;performer&quot;</code> and
              the extra fields folded into <code>message</code>: team copy to <code>dnvrspotlight@gmail.com</code> plus
              a receipt echoing the answers. Honeypot + IP limit already in place.
            </WfNote>
          </div>
        )}

        {step === "Done" && (
          <div className="flex flex-col gap-6">
            <WfBox label="Application received" className="py-10 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-zinc-400 bg-zinc-900 text-2xl text-zinc-100">
                ✓
              </div>
              <h2 className="mt-4 font-impact text-display-sm uppercase text-zinc-100">You&rsquo;re in the running</h2>
              <p className="mx-auto mt-2 max-w-lg text-body text-zinc-400">
                Check your inbox for a copy of your application. The production team books performers in January
                and will reach out either way.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <WfButton href="/wf/awards/nominate">Also nominate &rarr;</WfButton>
                <WfButton href="/wf/awards/start" variant="secondary">
                  Back to the paths
                </WfButton>
              </div>
            </WfBox>
            <WfNote kind="cms">
              Shows up in the Backstage inbox (B5) tagged &ldquo;performer&rdquo;. Booking decisions stay outside the
              awards review and voting tools.
            </WfNote>
          </div>
        )}
      </WfSection>
    </>
  );
}
