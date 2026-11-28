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
  WfPill,
  WfTabs,
} from "@/components/wireframe";
import { categories, nominees, season } from "../../_data";
import { one, type SearchParams } from "../../_util";

export const metadata: Metadata = { title: "B8 Media Library" };

/** Sample assets only. Tags mirror the planned media tags (0009). */
const MEDIA_ITEMS = [
  { id: "med_1", name: "ogden_stage_lighting_01.jpg", size: "4.2 MB", event: "Awards ceremony", category: "", nominee: "", credit: "Devon Miller", status: "approved" },
  { id: "med_2", name: "marcus_delray_solo_38.jpg", size: "3.8 MB", event: "Spotlight Connects", category: "Artist of the Year", nominee: "Marcus Delray", credit: "Alex Chen", status: "approved" },
  { id: "med_3", name: "crowd_reaction_balcony.jpg", size: "5.1 MB", event: "Awards ceremony", category: "", nominee: "", credit: "Alex Chen", status: "pending" },
  { id: "med_4", name: "trophy_engraving_macro.jpg", size: "6.4 MB", event: "Awards ceremony", category: "", nominee: "", credit: "Jordan Ortiz", status: "approved" },
  { id: "med_5", name: "cypher_session_rino.jpg", size: "2.9 MB", event: "Spotlight Connects", category: "Community Champion", nominee: "", credit: "", status: "pending" },
  { id: "med_6", name: "backstage_curtain_prep.jpg", size: "4.5 MB", event: "Awards ceremony", category: "", nominee: "", credit: "Jordan Ortiz", status: "pending" },
] as const;

const EVENTS = ["Awards ceremony", "Spotlight Connects"];

export default async function B8Media({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const status = one(sp.status, "all");
  const editing = MEDIA_ITEMS.find((m) => m.id === one(sp.edit, ""));
  const items = status === "all" ? MEDIA_ITEMS : MEDIA_ITEMS.filter((m) => m.status === status);
  const count = (s: string) => MEDIA_ITEMS.filter((m) => m.status === s).length;

  return (
    <>
      <div className="border-b border-zinc-800 bg-zinc-900/40 px-6 py-2.5 md:px-10">
        <WfTabs
          label="Filter by approval"
          items={[
            { label: `All (${MEDIA_ITEMS.length})`, href: "/wf/backstage/media", active: status === "all" },
            { label: `Pending (${count("pending")})`, href: "/wf/backstage/media?status=pending", active: status === "pending" },
            { label: `Approved (${count("approved")})`, href: "/wf/backstage/media?status=approved", active: status === "approved" },
          ]}
        />
      </div>

      <WfSection>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <WfPageTitle
            eyebrow="Asset Management"
            title="Media Library"
            description="Upload event photos and video, tag them by event, category, nominee and photographer credit, then approve them for the public gallery."
          />
          <div className="shrink-0">
            <WfButton href="#upload">+ Upload</WfButton>
          </div>
        </div>

        {/* UPLOAD ZONE */}
        <div id="upload" className="mt-6 mb-8 scroll-mt-24 rounded-card border border-dashed border-zinc-700 bg-zinc-900/40 p-8 text-center">
          <div aria-hidden="true" className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-zinc-600 bg-zinc-800 text-lg text-zinc-200">
            ↑
          </div>
          <h2 className="mt-3 font-heading text-title text-zinc-100">Upload media</h2>
          <p className="mx-auto mt-1 max-w-md text-caption text-zinc-400">
            JPEG, PNG, WEBP, AVIF up to 15 MB; MP4/MOV video up to 200 MB. Uploads land as drafts until approved.
          </p>
          <div className="mt-4 flex justify-center">
            <label htmlFor="wf-media-files" className="cursor-pointer rounded border border-zinc-600 bg-zinc-100 px-4 py-1.5 font-mono text-xs uppercase font-medium text-zinc-950 hover:bg-white">
              Browse files&hellip;
            </label>
            <input id="wf-media-files" type="file" multiple className="sr-only" accept="image/*,video/mp4,video/quicktime" />
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_320px] items-start">
          {/* MEDIA GRID */}
          <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => (
              <WfBox as="li" key={item.id} className={`flex flex-col justify-between ${editing?.id === item.id ? "border-zinc-300" : ""}`}>
                <div>
                  <WfImage label={item.name} ratio="16/9" className="mb-3" />
                  <h3 className="font-mono text-xs font-medium text-zinc-200 truncate">{item.name}</h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {[item.event, item.category, item.nominee].filter(Boolean).map((t) => (
                      <WfPill key={t}>{t}</WfPill>
                    ))}
                  </div>
                  <p className="mt-2 text-[11px] text-zinc-400">
                    {item.credit ? `Photo: ${item.credit}` : "Credit missing — required before approval"} &middot; {item.size}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-zinc-800 flex items-center justify-between gap-2">
                  <WfPill strong={item.status === "approved"}>{item.status === "approved" ? "Approved · public" : "Pending"}</WfPill>
                  <div className="flex gap-3">
                    <Link
                      href={`/wf/backstage/media?edit=${item.id}${status === "all" ? "" : `&status=${status}`}#tag-editor`}
                      className="font-mono text-xs text-zinc-200 underline hover:text-white"
                    >
                      Tag<span className="sr-only"> {item.name}</span>
                    </Link>
                    {item.status !== "approved" && (
                      <button type="button" className="font-mono text-xs text-zinc-200 underline hover:text-white" disabled={!item.credit}>
                        Approve
                      </button>
                    )}
                  </div>
                </div>
              </WfBox>
            ))}
          </ul>

          {/* TAG EDITOR */}
          <aside id="tag-editor" className="scroll-mt-24 lg:sticky lg:top-24">
            <WfBox label={editing ? `Tags · ${editing.name}` : "Tag editor"}>
              {editing ? (
                <div className="flex flex-col gap-3">
                  <WfField as="select" name="tag_event" label="Event" defaultValue={editing.event} options={EVENTS} />
                  <WfField
                    as="select"
                    name="tag_category"
                    label="Category"
                    defaultValue={editing.category}
                    options={[{ value: "", label: "— none —" }, ...categories.map((c) => ({ value: c.name, label: c.name }))]}
                  />
                  <WfField
                    as="select"
                    name="tag_nominee"
                    label="Nominee"
                    defaultValue={editing.nominee}
                    options={[{ value: "", label: "— none —" }, ...nominees.map((n) => ({ value: n.name, label: n.name }))]}
                  />
                  <WfField name="tag_credit" label="Photographer credit" defaultValue={editing.credit} required />
                  <WfField name="tag_season" label="Season" defaultValue={String(season.year)} />
                  <WfField as="textarea" name="tag_alt" label="Alt text" placeholder="Describe the photo for screen readers." />
                  <div className="flex gap-2">
                    <WfButton size="sm">Save tags</WfButton>
                    <WfButton size="sm" variant="secondary" href={`/wf/backstage/media${status === "all" ? "" : `?status=${status}`}`}>
                      Close
                    </WfButton>
                  </div>
                </div>
              ) : (
                <p className="text-caption text-zinc-400">Pick &ldquo;Tag&rdquo; on an asset to edit its event, category, nominee, credit and alt text.</p>
              )}
            </WfBox>
          </aside>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <WfNote kind="security">
            Buckets: <code>media-private</code> = staff drafts (unapproved uploads); <code>media-public</code> = approved,
            CDN-served. Nominee proof images never live here &mdash; they go to <code>nominee-uploads</code> (private,
            signed URLs, 10 MB) and are reviewed in B3.
          </WfNote>
          <WfNote kind="security">
            L10 roles: <code>media</code> can upload + tag only; <code>editor</code> (and owner) approves for public and
            deletes. Approval moves the object to <code>media-public</code> and writes <code>audit_log</code>.
          </WfNote>
          <WfNote kind="data">
            <code>media_assets</code> (0004) + planned tags/approval columns (0009). The public gallery (W13) filters by
            these tags and always shows the credit.
          </WfNote>
        </div>
      </WfSection>
    </>
  );
}
