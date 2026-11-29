import type { Metadata } from "next";
import {
  WfBox,
  WfButton,
  WfPageTitle,
  WfSection,
} from "@/components/wireframe";
import { org } from "@/config/organization";
import { categories, phase, season, spell } from "../../_data";

export const metadata: Metadata = { title: "W14 Press & Media" };

const RELEASES = [
  {
    date: phase("nominations").opens,
    title: `Denver Spotlight Opens ${season.year} Nominations Across ${spell(categories.length, true)} Categories`,
    outlet: "Press Release · Denver, CO",
  },
  {
    date: "Oct 15, 2026",
    title: `Denver Spotlight Announces ${season.venue} as Venue for the ${season.year} Ceremony`,
    outlet: "Press Release · Denver, CO",
  },
  {
    date: "Sep 20, 2026",
    title: "Spotlight Connects Wraps Summer Season at Number 38 With Record Attendance",
    outlet: "Press Release · Denver, CO",
  },
];

export default function W14Press() {
  return (
    <>
      <WfSection>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <WfPageTitle
            eyebrow="Media Center"
            title="Press Kit &amp; Media Credentials"
            description="Resources for journalists, editors, broadcasters, and photographers covering Denver's independent creative culture."
          />
          <div className="shrink-0">
            <WfButton href="/wf/contact?track=paparazzi">
              Request Media Pass &rarr;
            </WfButton>
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1.3fr_1fr] items-start">
          <div className="flex flex-col gap-6">
            <WfBox label="Latest Press Announcements">
              <div className="divide-y divide-zinc-800">
                {RELEASES.map((r) => (
                  <div key={r.title} className="py-4">
                    <span className="font-mono text-caption text-zinc-500">{r.date} · {r.outlet}</span>
                    <h3 className="mt-1 font-heading text-title text-zinc-100">{r.title}</h3>
                    <div className="mt-2">
                      <span className="font-mono text-xs text-zinc-500">
                        Full release: PDF attached in CMS (no page yet)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </WfBox>

            <WfBox label="Brand Assets &amp; Logos">
              <p className="text-body text-zinc-300">
                Official high-resolution vector and transparent PNG assets for digital, broadcast, and print publication.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="border border-zinc-800 rounded p-3 flex justify-between items-center">
                  <div>
                    <p className="font-medium text-zinc-200">Denver Spotlight Wordmark</p>
                    <span className="font-mono text-[10px] text-zinc-500">SVG · Dark / Light</span>
                  </div>
                  <button type="button" className="font-mono text-xs text-zinc-300 underline">
                    Download
                  </button>
                </div>
                <div className="border border-zinc-800 rounded p-3 flex justify-between items-center">
                  <div>
                    <p className="font-medium text-zinc-200">Ceremony Emblem {season.year}</p>
                    <span className="font-mono text-[10px] text-zinc-500">PNG / Vector · 300 DPI</span>
                  </div>
                  <button type="button" className="font-mono text-xs text-zinc-300 underline">
                    Download
                  </button>
                </div>
              </div>
            </WfBox>
          </div>

          <div className="flex flex-col gap-6">
            <WfBox label="Media Contact">
              <span className="font-mono text-[10px] uppercase text-zinc-500">Press Inquiries</span>
              <p className="mt-1 font-medium text-zinc-100">{org.publicEmail}</p>
              <p className="mt-2 text-caption text-zinc-400">
                Interviews with founders, committee members, and category finalists can be arranged with 24 hours notice.
              </p>
            </WfBox>

            <WfBox label="Photo &amp; Broadcast Guidelines">
              <ul className="space-y-2 text-caption text-zinc-300">
                <li className="flex items-start gap-2">
                  <span className="text-zinc-500">&bull;</span>
                  <span>Photo passes grant stage pit and press row access during the Feb 22 ceremony.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-zinc-500">&bull;</span>
                  <span>Audio board feed patches available upon advance technical request.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-zinc-500">&bull;</span>
                  <span>Editorial attribution: &ldquo;{season.name}&rdquo;.</span>
                </li>
              </ul>
            </WfBox>
          </div>
        </div>
      </WfSection>
    </>
  );
}
