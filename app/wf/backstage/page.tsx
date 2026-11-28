import type { Metadata } from "next";
import Link from "next/link";
import {
  WfBox,
  WfButton,
  WfNote,
  WfPageTitle,
  WfSection,
  WfStat,
  WfPhaseBadge,
  WfTabs,
  WfSetting,
} from "@/components/wireframe";
import { categories, season } from "../_data";
import { one, type SearchParams } from "../_util";

export const metadata: Metadata = { title: "B2 Backstage Overview" };

export default async function B2Overview({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const currentRole = one(sp.role, "owner");

  return (
    <>
      <div className="border-b border-zinc-800 bg-zinc-900/40 px-6 py-2.5 md:px-10">
        <WfTabs
          label="Preview staff role"
          items={[
            { label: "Owner (Admin)", href: "/wf/backstage?role=owner", active: currentRole === "owner" },
            { label: "Committee", href: "/wf/backstage?role=committee", active: currentRole === "committee" },
            { label: "Editor", href: "/wf/backstage?role=editor", active: currentRole === "editor" },
            { label: "Media Specialist", href: "/wf/backstage?role=media", active: currentRole === "media" },
          ]}
        />
      </div>

      <WfSection>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <WfPageTitle
            eyebrow="Staff Portal · Operations Hub"
            title={<>Season <WfSetting k="season.year">{season.year}</WfSetting> Overview</>}
            description="Operational command for nominations, voting integrity, committee curation, and editorial content."
          />
          <div className="shrink-0 flex items-center gap-3">
            <WfPhaseBadge phase="nominations" />
            <WfButton href="/wf/backstage/season" size="sm" variant="secondary">
              Configure Phases &rarr;
            </WfButton>
          </div>
        </div>

        {/* STAT TILES */}
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <WfStat
            label="Total Submissions"
            value="84"
            hint="12 pending committee review"
          />
          <WfStat
            label="Approved Finalists"
            value="38"
            hint={`Across ${categories.length} award categories`}
          />
          <WfStat
            label="Integrity Health"
            value="99.4%"
            hint="0 critical cluster anomalies"
          />
          <WfStat
            label="Unread Inquiries"
            value="6"
            hint="Sponsor & vendor messages"
          />
        </div>

        {/* CURRENT PHASE STATUS & ACTIONS */}
        <div className="mt-8 grid gap-8 lg:grid-cols-[1.3fr_1fr] items-start">
          <div className="flex flex-col gap-6">
            {/* PRIORITY TO-DO QUEUE */}
            <WfBox label="Priority Action Queue">
              <div className="divide-y divide-zinc-800">
                <div className="py-3.5 flex items-center justify-between">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 rounded-full border border-zinc-400 bg-zinc-800 text-zinc-100 px-2 py-0.5 font-mono text-[10px]">
                      Pending Review
                    </span>
                    <div>
                      <h3 className="font-medium text-zinc-100">12 Nominations Awaiting Review</h3>
                      <p className="text-caption text-zinc-400">
                        New submissions in Artist of the Year and DJ of the Year require committee scorecards.
                      </p>
                    </div>
                  </div>
                  <WfButton href="/wf/backstage/nominations?status=submitted" size="sm">
                    Open Queue
                  </WfButton>
                </div>

                <div className="py-3.5 flex items-center justify-between">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 rounded-full bg-zinc-700 text-zinc-300 px-2 py-0.5 font-mono text-[10px]">
                      Inbox
                    </span>
                    <div>
                      <h3 className="font-medium text-zinc-100">2 Sponsor Applications Pending</h3>
                      <p className="text-caption text-zinc-400">
                        Presenting and Gold sponsorship inquiries received via public form.
                      </p>
                    </div>
                  </div>
                  <WfButton href="/wf/backstage/inbox" size="sm" variant="secondary">
                    View Inbox
                  </WfButton>
                </div>

                <div className="py-3.5 flex items-center justify-between">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 rounded-full bg-zinc-700 text-zinc-300 px-2 py-0.5 font-mono text-[10px]">
                      Media
                    </span>
                    <div>
                      <h3 className="font-medium text-zinc-100">4 Ceremony Stills Ready for Approval</h3>
                      <p className="text-caption text-zinc-400">
                        Photographer Alex Chen uploaded batch #2 from Spotlight Connects season finale.
                      </p>
                    </div>
                  </div>
                  <WfButton href="/wf/backstage/media" size="sm" variant="secondary">
                    Review Media
                  </WfButton>
                </div>
              </div>
            </WfBox>

            {/* RECENT AUDIT ACTIVITY */}
            <WfBox label="Recent Staff Activity (Audit Snapshot)">
              <div className="space-y-3 font-mono text-caption text-zinc-400">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                  <span>elena.r approved nomination #nom_8912 (Marcus Delray)</span>
                  <span className="text-zinc-500">14m ago</span>
                </div>
                <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                  <span>marcus.v updated category criteria: Breakout Act</span>
                  <span className="text-zinc-500">1h ago</span>
                </div>
                <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                  <span>admin invited staff member: sora.kim as committee</span>
                  <span className="text-zinc-500">3h ago</span>
                </div>
              </div>
              <div className="mt-4 pt-2">
                <Link
                  href="/wf/backstage/audit"
                  className="font-mono text-xs text-zinc-300 underline"
                >
                  View full immutable audit trail &rarr;
                </Link>
              </div>
            </WfBox>
          </div>

          {/* SIDEBAR: SEASON PHASES */}
          <div className="flex flex-col gap-6">
            <WfBox label="Season Phase Timeline">
              <div className="space-y-4">
                {season.phases.map((p, i) => (
                  <div
                    key={p.key}
                    className={`rounded border p-3 ${p.key === "nominations" ? "border-zinc-400 bg-zinc-900" : "border-zinc-800 bg-zinc-950"}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-heading text-title text-zinc-100">{p.label}</span>
                      <span className="font-mono text-[10px] uppercase text-zinc-400">
                        {p.key === "nominations" ? "Active Now" : `Phase 0${i + 1}`}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-caption text-zinc-400">
                      {p.opens} &ndash; {p.closes}
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-3 border-t border-zinc-800">
                <WfButton href="/wf/backstage/season" size="sm" variant="secondary" className="w-full justify-center">
                  Edit Dates &amp; Rules &rarr;
                </WfButton>
              </div>
            </WfBox>

            <WfNote kind="security">
              Per locked decision L10: Access is strictly role-checked on the server.
              `owner` can edit everything; `committee` can review nominations; `editor` edits content slots;
              `media` uploads press photos.
            </WfNote>
          </div>
        </div>
      </WfSection>
    </>
  );
}
