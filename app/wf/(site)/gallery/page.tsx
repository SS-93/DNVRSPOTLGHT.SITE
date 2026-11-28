import type { Metadata } from "next";
import Link from "next/link";
import {
  WfBox,
  WfImage,
  WfModal,
  WfNote,
  WfPageTitle,
  WfSection,
  WfTabs,
} from "@/components/wireframe";
import { one, type SearchParams } from "../../_util";

export const metadata: Metadata = { title: "W13 Event Gallery" };

const TAGS = ["all", "gala-2026", "connects", "backstage"] as const;

const PHOTOS = [
  { id: "1", title: "Stage Lighting · Ogden Theatre", event: "Awards Gala 2026", photographer: "Devon Miller", ratio: "16/9" as const, tag: "gala-2026" },
  { id: "2", title: "Marcus Delray Solo · Number 38", event: "Spotlight Connects", photographer: "Alex Chen", ratio: "4/3" as const, tag: "connects" },
  { id: "3", title: "Lobby Red Carpet Arrivals", event: "Awards Gala 2026", photographer: "Devon Miller", ratio: "1/1" as const, tag: "gala-2026" },
  { id: "4", title: "Soundcheck Whispers", event: "Backstage & Studio", photographer: "Jordan Ortiz", ratio: "4/3" as const, tag: "backstage" },
  { id: "5", title: "Crowd Cypher · Levitt Pavilion", event: "Spotlight Connects", photographer: "Alex Chen", ratio: "16/9" as const, tag: "connects" },
  { id: "6", title: "Trophy Engraving Detail", event: "Awards Gala 2026", photographer: "Jordan Ortiz", ratio: "1/1" as const, tag: "gala-2026" },
];

export default async function W13Gallery({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const activeTag = one(sp.tag, "all");
  const modalPhotoId = one(sp.photo);

  const filtered =
    activeTag === "all" ? PHOTOS : PHOTOS.filter((p) => p.tag === activeTag);

  const activePhoto = modalPhotoId ? PHOTOS.find((p) => p.id === modalPhotoId) : null;

  return (
    <>
      <div className="border-b border-zinc-800 px-6 py-3 md:px-10">
        <WfTabs
          label="Filter by collection"
          items={TAGS.map((t) => ({
            label: t === "all" ? "All Event Media" : t === "gala-2026" ? "Awards Gala 2026" : t === "connects" ? "Spotlight Connects" : "Backstage & Studio",
            href: `/wf/gallery?tag=${t}`,
            active: t === activeTag,
          }))}
        />
      </div>

      <WfSection>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <WfPageTitle
            eyebrow="Visual Archives"
            title="The Event Gallery"
            description="Moments from Denver Spotlight ceremonies, monthly showcases, and behind-the-scenes community gatherings."
          />
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <WfBox key={item.id} className="group flex flex-col justify-between">
              <div>
                <Link href={`/wf/gallery?tag=${activeTag}&photo=${item.id}`} scroll={false} className="block mb-3">
                  <WfImage label={item.title} ratio={item.ratio} />
                </Link>
                <div className="flex items-center justify-between text-caption font-mono text-zinc-500">
                  <span>{item.event}</span>
                  <span>Photo #{item.id}</span>
                </div>
                <h3 className="mt-1 font-heading text-title text-zinc-100">{item.title}</h3>
                <p className="mt-1 text-[11px] text-zinc-400">Photo by {item.photographer}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-zinc-800 flex justify-between items-center">
                <Link
                  href={`/wf/gallery?tag=${activeTag}&photo=${item.id}`}
                  scroll={false}
                  className="font-mono text-xs text-zinc-300 underline"
                >
                  Expand / View Full &rarr;
                </Link>
                <span className="font-mono text-[10px] text-zinc-500">CC BY-NC 4.0</span>
              </div>
            </WfBox>
          ))}
        </div>

        {/* LIGHTBOX MODAL */}
        {activePhoto && (
          <WfModal
            title={activePhoto.title}
            closeHref={`/wf/gallery?tag=${activeTag}`}
          >
            <div className="space-y-4">
              <WfImage label={activePhoto.title} ratio="16/9" />
              <div className="flex items-center justify-between font-mono text-xs text-zinc-400">
                <span>{activePhoto.event}</span>
                <span>Photographer: {activePhoto.photographer}</span>
              </div>
              <p className="text-body text-zinc-300">
                High-resolution press asset licensed for editorial coverage. Courtesy of Denver Spotlight LLC.
              </p>
              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  className="rounded border border-zinc-700 bg-zinc-900 px-3 py-1.5 font-mono text-xs text-zinc-200"
                >
                  Download Hi-Res JPEG
                </button>
              </div>
            </div>
          </WfModal>
        )}

        <div className="mt-12">
          <WfNote kind="cms">
            Media library items are stored in <code>media-public</code> Supabase bucket. Curated, tagged,
            and approved for public display via Backstage Media Library (B8).
          </WfNote>
        </div>
      </WfSection>
    </>
  );
}
