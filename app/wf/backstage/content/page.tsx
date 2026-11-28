import type { Metadata } from "next";
import Link from "next/link";
import {
  WfBox,
  WfButton,
  WfField,
  WfNote,
  WfPageTitle,
  WfSection,
  WfTabs,
  WfPill,
} from "@/components/wireframe";
import { one, type SearchParams } from "../../_util";

export const metadata: Metadata = { title: "B7 Content Slot Editor" };

const PAGES = ["home", "awards-hub", "about", "connects"] as const;

const SLOTS = [
  { page: "home", key: "home.hero.tagline", label: "Hero Primary Tagline", type: "text", status: "published", updated: "Nov 12 by elena.r" },
  { page: "home", key: "home.hero.video_caption", label: "Video Scrim Caption", type: "text", status: "draft", updated: "Yesterday by marcus.v" },
  { page: "awards-hub", key: "awards.hub.story_p1", label: "The Story (Paragraph 1)", type: "markdown", status: "published", updated: "Nov 10 by elena.r" },
  { page: "awards-hub", key: "awards.hub.story_p2", label: "The Story (Paragraph 2)", type: "markdown", status: "published", updated: "Nov 10 by elena.r" },
  { page: "about", key: "about.mission", label: "Mission Statement", type: "markdown", status: "published", updated: "Oct 28 by sora.k" },
  { page: "connects", key: "connects.hero.subtitle", label: "Connects Season Headline", type: "text", status: "draft", updated: "Today by editor" },
];

export default async function B7ContentEditor({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const activePage = one(sp.page, "home");

  const filteredSlots = SLOTS.filter((s) => s.page === activePage);

  return (
    <>
      <div className="border-b border-zinc-800 bg-zinc-900/40 px-6 py-2.5 md:px-10">
        <WfTabs
          label="Select page"
          items={PAGES.map((p) => ({
            label: p === "home" ? "Awards Home (/)" : p === "awards-hub" ? "Awards Hub (/awards)" : p === "about" ? "About Us (/about)" : "Connects (/events)",
            href: `/wf/backstage/content?page=${p}`,
            active: p === activePage,
          }))}
        />
      </div>

      <WfSection>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <WfPageTitle
            eyebrow="Editorial &amp; CMS"
            title="Content Slot Editor"
            description="Edit text, headlines, and media slots across public routes. Supports drafting, side-by-side previewing, and atomic publishing."
          />
          <div className="shrink-0 flex gap-2">
            <WfButton href="/wf/backstage/content?published=true" size="sm">
              Publish All Drafts &rarr;
            </WfButton>
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1.3fr_1fr] items-start">
          {/* SLOTS LIST & INLINE EDITOR */}
          <div className="flex flex-col gap-6">
            {filteredSlots.map((slot) => (
              <WfBox key={slot.key} label={`Slot · ${slot.key}`}>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-heading text-title text-zinc-100">{slot.label}</h3>
                    <span className="font-mono text-[10px] text-zinc-500">Last edited: {slot.updated}</span>
                  </div>
                  <WfPill strong={slot.status === "published"}>
                    {slot.status === "published" ? "Published" : "Draft (Unsaved)"}
                  </WfPill>
                </div>

                <div className="mt-2">
                  <WfField
                    as={slot.type === "markdown" ? "textarea" : "input"}
                    label="Slot Value"
                    name={slot.key}
                    defaultValue={
                      slot.key === "home.hero.tagline"
                        ? "Illuminating the artists, innovators, and cultural leaders of Denver."
                        : slot.key === "home.hero.video_caption"
                        ? "Live from the 2026 Ogden Theatre Gala."
                        : "Denver's creative ecosystem is fueled by relentless grit, subterranean clubs, vibrant warehouse galleries, and community roots."
                    }
                  />
                </div>

                <div className="mt-4 pt-3 border-t border-zinc-800 flex justify-between items-center">
                  <span className="font-mono text-[11px] text-zinc-500">Type: {slot.type}</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="rounded border border-zinc-700 bg-zinc-900 px-3 py-1 font-mono text-xs text-zinc-200 hover:border-zinc-500"
                    >
                      Save Draft
                    </button>
                    <button
                      type="button"
                      className="rounded border border-zinc-500 bg-zinc-100 px-3 py-1 font-mono text-xs text-zinc-950 font-medium hover:bg-white"
                    >
                      Publish Slot
                    </button>
                  </div>
                </div>
              </WfBox>
            ))}
          </div>

          {/* SIDEBAR: WORKFLOW INFO */}
          <div className="flex flex-col gap-6">
            <WfBox label="Publishing Workflow">
              <ol className="space-y-3 text-caption text-zinc-300 list-decimal pl-4">
                <li>Edits save immediately to the <code>content_slots</code> draft buffer.</li>
                <li>Preview wireframes and live pages reflect draft content when authenticated as staff.</li>
                <li>Publishing atomically pushes the slot to production edge caches.</li>
              </ol>
            </WfBox>

            <WfBox label="Target Page Preview">
              <p className="text-caption text-zinc-400">
                View how slots render in the active layout:
              </p>
              <div className="mt-3">
                <Link
                  href={activePage === "home" ? "/wf/home" : activePage === "awards-hub" ? "/wf/awards" : activePage === "about" ? "/wf/about" : "/wf/events/spotlight-connects"}
                  className="font-mono text-xs text-zinc-200 underline"
                >
                  Open public wireframe preview &rarr;
                </Link>
              </div>
            </WfBox>

            <WfNote kind="cms">
              Managed via <code>content_slots</code> table. Access granted to <code>owner</code> and{" "}
              <code>editor</code> roles.
            </WfNote>
          </div>
        </div>
      </WfSection>
    </>
  );
}
