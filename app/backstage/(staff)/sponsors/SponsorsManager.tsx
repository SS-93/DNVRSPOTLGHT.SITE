"use client";

import { useActionState, useOptimistic, useState, useTransition } from "react";
import { Award, ExternalLink, ImageIcon, LayoutGrid, ListOrdered, Pencil, Plus, Trash2, X } from "lucide-react";
import {
  saveSponsorAction,
  deleteSponsorAction,
  saveSponsorsCopyAction,
  reorderSponsorsAction,
  type SponsorActionState,
} from "@/lib/actions/sponsors";
import {
  SPONSOR_TIER_LABELS,
  SPONSOR_TIER_ORDER,
  type SponsorItem,
  type SponsorsCmsConfig,
} from "@/lib/sponsors-config";
import { Alert, Card, Field, Submit } from "@/components/backstage/ui";
import OrderedCrudTable, { type OrderedCrudItem } from "@/components/backstage/OrderedCrudTable";

export default function SponsorsManager({ config }: { config: SponsorsCmsConfig }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SponsorItem | null>(null);
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const [orderedSponsors, setOptimisticSponsors] = useOptimistic(config.sponsors);
  const [reorderPending, startReorder] = useTransition();

  const [copyState, copyAction, copyPending] = useActionState<SponsorActionState, FormData>(
    saveSponsorsCopyAction,
    {},
  );
  const [sponsorState, sponsorAction, sponsorPending] = useActionState<
    SponsorActionState,
    FormData
  >(async (prev, fd) => {
    const res = await saveSponsorAction(prev, fd);
    if (res.message) {
      setModalOpen(false);
      setEditing(null);
    }
    return res;
  }, {});

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Sponsors &amp; Cultural Partners
          </h1>
          <p className="text-sm text-neutral-400">
            Add, reorder, and edit official sponsors with direct logo &amp; featured media uploads. Active sponsors showcase on <code className="text-[#d8b4fe]">/get-involved/sponsors</code> with interactive hover-reveal cursor previews powered by their uploaded media.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/get-involved/sponsors"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded border border-purple-500/40 bg-purple-950/30 px-3 py-1.5 text-xs font-semibold text-purple-200 hover:border-purple-400 hover:text-white"
          >
            View /get-involved/sponsors
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-purple-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow hover:bg-purple-500"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Sponsor / Partner
          </button>
        </div>
      </div>

      {/* Sponsors List */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-300">
            Sponsors &amp; Partners ({orderedSponsors.length})
          </h2>
          <div className="inline-flex rounded-full border border-white/10 bg-neutral-950 p-0.5 font-mono text-[10px] uppercase tracking-wider">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 transition ${
                viewMode === "table"
                  ? "bg-purple-600 text-white"
                  : "text-neutral-400 hover:text-white"
              }`}
            >
              <ListOrdered className="h-3 w-3" />
              Ordered Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode("cards")}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 transition ${
                viewMode === "cards"
                  ? "bg-purple-600 text-white"
                  : "text-neutral-400 hover:text-white"
              }`}
            >
              <LayoutGrid className="h-3 w-3" />
              Media Cards
            </button>
          </div>
        </div>

        {sponsorState.message ? <Alert tone="success">{sponsorState.message}</Alert> : null}
        {sponsorState.error ? <Alert>{sponsorState.error}</Alert> : null}

        {viewMode === "table" ? (
          <OrderedCrudTable
            title="Sponsor Display Order"
            itemLabel="sponsors"
            searchPlaceholder="Filter sponsors or tiers..."
            emptyTitle="No sponsors added yet"
            emptyDescription='Click "Add Sponsor / Partner" above to upload sponsor logos, featured campaign banners, and links.'
            reorderDisabled={reorderPending}
            items={orderedSponsors.map(
              (sp): OrderedCrudItem & { raw: SponsorItem } => ({
                id: sp.id,
                title: sp.name,
                subtitle: sp.description,
                badge: SPONSOR_TIER_LABELS[sp.tier],
                status: {
                  label: sp.active ? "Visible on Site" : "Hidden",
                  active: sp.active,
                },
                thumbnailUrl: sp.logoUrl ?? sp.bannerUrl,
                thumbnailFit: sp.logoUrl ? "contain" : "cover",
                href: sp.websiteUrl,
                hrefLabel: "Website",
                raw: sp,
              }),
            )}
            onReorder={(orderedIds) => {
              const byId = new Map(orderedSponsors.map((s) => [s.id, s]));
              const next = orderedIds
                .map((id) => byId.get(id))
                .filter((s): s is SponsorItem => Boolean(s));
              startReorder(async () => {
                setOptimisticSponsors(next);
                await reorderSponsorsAction(orderedIds);
              });
            }}
            onEdit={(item) => {
              setEditing(item.raw);
              setModalOpen(true);
            }}
            onDelete={async (item) => {
              const fd = new FormData();
              fd.set("id", item.id);
              await deleteSponsorAction(fd);
            }}
          />
        ) : orderedSponsors.length === 0 ? (
          <Card>
            <div className="space-y-2 py-10 text-center text-neutral-400">
              <Award className="mx-auto h-8 w-8 text-purple-400" />
              <p className="text-sm font-semibold text-white">No sponsors added yet</p>
              <p className="text-xs">
                Click <strong className="text-white">Add Sponsor / Partner</strong> above to upload sponsor logos, featured campaign banners, and links.
              </p>
            </div>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {orderedSponsors.map((sp) => (
              <Card key={sp.id} className="space-y-3">
                {sp.bannerUrl ? (
                  <div className="h-28 w-full overflow-hidden rounded-lg border border-neutral-800 bg-black">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={sp.bannerUrl}
                      alt={`${sp.name} featured media`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : null}

                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {sp.logoUrl ? (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-neutral-800 bg-black/80 p-1.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={sp.logoUrl}
                          alt={`${sp.name} logo`}
                          className="h-full w-full object-contain"
                        />
                      </div>
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-neutral-800 bg-neutral-900 text-neutral-500">
                        <ImageIcon className="h-5 w-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-white">{sp.name}</h3>
                      <span className="inline-block rounded-full border border-purple-500/35 bg-purple-950/35 px-2 py-0.5 font-mono text-[10px] uppercase text-[#d8b4fe]">
                        {SPONSOR_TIER_LABELS[sp.tier]}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(sp);
                        setModalOpen(true);
                      }}
                      className="rounded border border-neutral-700 p-1.5 text-neutral-300 hover:border-purple-500 hover:text-white"
                      title="Edit sponsor"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <form action={deleteSponsorAction}>
                      <input type="hidden" name="id" value={sp.id} />
                      <button
                        type="submit"
                        onClick={(e) => {
                          if (!confirm(`Delete sponsor "${sp.name}"?`)) e.preventDefault();
                        }}
                        className="rounded border border-neutral-800 p-1.5 text-neutral-500 hover:border-red-700 hover:text-red-400"
                        title="Delete sponsor"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  </div>
                </div>

                {sp.description ? (
                  <p className="line-clamp-2 text-xs text-neutral-400">{sp.description}</p>
                ) : null}

                <div className="flex items-center justify-between border-t border-neutral-900 pt-2 text-[11px]">
                  <span
                    className={
                      sp.active ? "font-mono text-emerald-400" : "font-mono text-neutral-500"
                    }
                  >
                    {sp.active ? "● Visible on Site" : "○ Hidden"}
                  </span>
                  {sp.websiteUrl ? (
                    <a
                      href={sp.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-purple-300 hover:text-white"
                    >
                      Website
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : null}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Sponsors Page Copy & Deck Settings */}
      <Card className="space-y-4 border-neutral-800 bg-neutral-950/90">
        <h2 className="text-sm font-bold text-white">Sponsors Page Header &amp; Deck Link</h2>
        {copyState.message ? <Alert tone="success">{copyState.message}</Alert> : null}
        {copyState.error ? <Alert>{copyState.error}</Alert> : null}

        <form action={copyAction} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Showcase Headline" name="headline" defaultValue={config.headline} />
            <Field
              label="Sponsorship Deck URL (Optional)"
              name="deck_url"
              type="url"
              defaultValue={config.deckUrl ?? ""}
              placeholder="https://... (PDF or Canva link)"
            />
          </div>

          <div className="space-y-1">
            <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
              Sponsors Page Intro Copy
            </label>
            <textarea
              name="intro"
              rows={3}
              defaultValue={config.intro}
              className="w-full rounded-lg border border-neutral-800 bg-neutral-900 p-3 text-sm text-white outline-none focus:border-purple-500"
            />
          </div>

          <div className="flex justify-end">
            <Submit pending={copyPending}>Save Sponsors Settings</Submit>
          </div>
        </form>
      </Card>

      {/* Add / Edit Sponsor Modal */}
      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
          <div className="relative max-h-[90vh] w-full max-w-lg space-y-5 overflow-y-auto rounded-2xl border border-neutral-800 bg-neutral-950 p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <h2 className="text-lg font-bold text-white">
                {editing ? `Edit ${editing.name}` : "Add Sponsor / Partner"}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setModalOpen(false);
                  setEditing(null);
                }}
                className="rounded-full border border-neutral-800 p-1 text-neutral-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form action={sponsorAction} className="space-y-4">
              {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
              {editing?.logoUrl ? (
                <input type="hidden" name="existing_logo_url" value={editing.logoUrl} />
              ) : null}
              {editing?.bannerUrl ? (
                <input type="hidden" name="existing_banner_url" value={editing.bannerUrl} />
              ) : null}

              <div className="grid grid-cols-2 gap-4">
                <Field
                  label="Sponsor Name *"
                  name="name"
                  required
                  defaultValue={editing?.name ?? ""}
                  placeholder="e.g. Mile High Audio"
                />
                <div className="space-y-1">
                  <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                    Tier
                  </label>
                  <select
                    name="tier"
                    defaultValue={editing?.tier ?? "community"}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-purple-500"
                  >
                    {SPONSOR_TIER_ORDER.map((t) => (
                      <option key={t} value={t}>
                        {SPONSOR_TIER_LABELS[t]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <Field
                label="Website URL (Optional)"
                name="website_url"
                type="url"
                defaultValue={editing?.websiteUrl ?? ""}
                placeholder="https://..."
              />

              <div className="space-y-1">
                <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                  Sponsor Logo Upload (PNG / SVG / WEBP / JPG)
                </label>
                <input
                  type="file"
                  name="logo_file"
                  accept="image/jpeg,image/png,image/webp,image/avif,image/svg+xml"
                  className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-neutral-300 file:mr-3 file:rounded file:border-0 file:bg-purple-600 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                  Featured Photo / Campaign Banner Upload (Optional)
                </label>
                <input
                  type="file"
                  name="banner_file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-neutral-300 file:mr-3 file:rounded file:border-0 file:bg-neutral-800 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-neutral-200"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                  Short Blurb (Optional)
                </label>
                <textarea
                  name="description"
                  rows={2}
                  defaultValue={editing?.description ?? ""}
                  placeholder="How this partner supports Denver's creative community..."
                  className="w-full rounded-lg border border-neutral-800 bg-neutral-900 p-2.5 text-sm text-white outline-none focus:border-purple-500"
                />
              </div>

              <div className="flex items-center justify-between border-t border-neutral-800 pt-3">
                <Submit pending={sponsorPending}>
                  {editing ? "Save Sponsor" : "Add Sponsor"}
                </Submit>
                <button
                  type="button"
                  onClick={() => {
                    setModalOpen(false);
                    setEditing(null);
                  }}
                  className="text-xs text-neutral-400 hover:text-white"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
