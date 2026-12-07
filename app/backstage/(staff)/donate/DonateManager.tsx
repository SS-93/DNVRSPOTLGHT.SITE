"use client";

import { useActionState, useOptimistic, useState, useTransition } from "react";
import {
  ExternalLink,
  Heart,
  Pencil,
  Plus,
  ToggleLeft,
  ToggleRight,
  Trash2,
  X,
} from "lucide-react";
import {
  toggleDonatePublishedAction,
  saveDonateCopyAction,
  saveDonationPortalAction,
  deleteDonationPortalAction,
  type DonateActionState,
} from "@/lib/actions/donate";
import {
  DONATION_PLATFORM_LABELS,
  type DonatePageConfig,
  type DonationPlatform,
  type DonationPortal,
} from "@/lib/donate-config";
import { Alert, Card, Field, Submit } from "@/components/backstage/ui";

export default function DonateManager({ config }: { config: DonatePageConfig }) {
  const [published, setOptimisticPublished] = useOptimistic(config.isPublished);
  const [togglePending, startToggle] = useTransition();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPortal, setEditingPortal] = useState<DonationPortal | null>(null);

  const [copyState, copyAction, copyPending] = useActionState<DonateActionState, FormData>(
    saveDonateCopyAction,
    {},
  );
  const [portalState, portalAction, portalPending] = useActionState<DonateActionState, FormData>(
    async (prev, fd) => {
      const res = await saveDonationPortalAction(prev, fd);
      if (res.message) {
        setModalOpen(false);
        setEditingPortal(null);
      }
      return res;
    },
    {},
  );

  const handleTogglePublished = () => {
    const next = !published;
    const fd = new FormData();
    fd.set("published", next ? "true" : "false");
    startToggle(async () => {
      setOptimisticPublished(next);
      await toggleDonatePublishedAction(fd);
    });
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Donate Page &amp; Portals</h1>
          <p className="text-sm text-neutral-400">
            Add Cash App, PayPal, Venmo, Zelle, Stripe, or custom giving portals — and control when the public <code className="text-[#d8b4fe]">/donate</code> page goes live.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={published ? "/donate" : "/donate?preview=1"}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded border border-purple-500/40 bg-purple-950/30 px-3 py-1.5 text-xs font-semibold text-purple-200 hover:border-purple-400 hover:text-white"
          >
            {published ? "View Live /donate" : "Preview Draft /donate"}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            onClick={() => {
              setEditingPortal(null);
              setModalOpen(true);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-purple-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow hover:bg-purple-500"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Donation Portal
          </button>
        </div>
      </div>

      {/* Live / Draft Publish Toggle Card */}
      <Card className="border-purple-500/35 bg-neutral-950/90">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <Heart className="h-4 w-4 text-[#D50AE7]" />
              <h2 className="text-sm font-bold text-white">Public Donate Page Status</h2>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                  published
                    ? "border-emerald-500/40 bg-emerald-950/50 text-emerald-300"
                    : "border-neutral-700 bg-neutral-900 text-neutral-400"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    published ? "bg-emerald-400" : "bg-neutral-500"
                  }`}
                />
                {published ? "Published Live" : "Unpublished (Draft)"}
              </span>
            </div>
            <p className="text-xs text-neutral-400">
              {published
                ? "Public visitors at /donate see your active Cash App, PayPal, and giving portals."
                : "Visitors at /donate see a 'Launching Soon' notice with an email notify box until you publish live."}
            </p>
          </div>

          <button
            type="button"
            disabled={togglePending}
            onClick={handleTogglePublished}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition disabled:opacity-50 ${
              published
                ? "border-neutral-700 bg-neutral-900 text-neutral-200 hover:border-purple-500 hover:text-white"
                : "border-[#D50AE7] bg-[#D50AE7] text-white shadow-[0_0_20px_rgba(213,10,231,0.35)] hover:bg-[#a855f7]"
            }`}
          >
            {published ? (
              <>
                <ToggleRight className="h-4 w-4 text-emerald-400" />
                {togglePending ? "Updating…" : "Unpublish (Set Draft)"}
              </>
            ) : (
              <>
                <ToggleLeft className="h-4 w-4 text-white" />
                {togglePending ? "Publishing…" : "Publish /donate Live"}
              </>
            )}
          </button>
        </div>
      </Card>

      {/* Donation Portals List */}
      <div className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-300">
          Donation Portals ({config.portals.length})
        </h2>

        {portalState.message ? <Alert tone="success">{portalState.message}</Alert> : null}
        {portalState.error ? <Alert>{portalState.error}</Alert> : null}

        {config.portals.length === 0 ? (
          <Card>
            <div className="space-y-2 py-10 text-center text-neutral-400">
              <p className="text-sm font-semibold text-white">No donation portals added yet</p>
              <p className="text-xs">
                Click <strong className="text-white">Add Donation Portal</strong> to connect Cash App, PayPal, Venmo, Zelle, Stripe, or GoFundMe.
              </p>
            </div>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {config.portals.map((p) => (
              <Card key={p.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded-full border border-purple-500/35 bg-purple-950/35 px-2.5 py-0.5 font-mono text-[10px] uppercase text-[#d8b4fe]">
                      {DONATION_PLATFORM_LABELS[p.platform]}
                    </span>
                    <h3 className="mt-1.5 text-base font-bold text-white">{p.label}</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPortal(p);
                        setModalOpen(true);
                      }}
                      className="rounded border border-neutral-700 p-1.5 text-neutral-300 hover:border-purple-500 hover:text-white"
                      title="Edit portal"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <form action={deleteDonationPortalAction}>
                      <input type="hidden" name="id" value={p.id} />
                      <button
                        type="submit"
                        onClick={(e) => {
                          if (!confirm(`Delete "${p.label}"?`)) e.preventDefault();
                        }}
                        className="rounded border border-neutral-800 p-1.5 text-neutral-500 hover:border-red-700 hover:text-red-400"
                        title="Delete portal"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  </div>
                </div>

                {p.handle ? (
                  <p className="font-mono text-xs text-[#f5d0fe]">{p.handle}</p>
                ) : null}
                {p.url ? (
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block truncate font-mono text-[11px] text-neutral-400 underline underline-offset-4 hover:text-white"
                  >
                    {p.url}
                  </a>
                ) : null}
                {p.note ? <p className="text-xs text-neutral-400">{p.note}</p> : null}
                {p.qrImageUrl ? (
                  <div className="h-16 w-16 overflow-hidden rounded border border-neutral-700 bg-white p-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.qrImageUrl} alt={`${p.label} QR`} className="h-full w-full object-contain" />
                  </div>
                ) : null}
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Page Copy & Impact Editor */}
      <Card className="space-y-4 border-neutral-800 bg-neutral-950/90">
        <h2 className="text-sm font-bold text-white">Donate Page Copy &amp; Impact Highlights</h2>
        {copyState.message ? <Alert tone="success">{copyState.message}</Alert> : null}
        {copyState.error ? <Alert>{copyState.error}</Alert> : null}

        <form action={copyAction} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Eyebrow Label" name="eyebrow" defaultValue={config.eyebrow} />
            <Field label="Headline" name="headline" defaultValue={config.headline} required />
          </div>

          <div className="space-y-1">
            <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
              Main Giving Story
            </label>
            <textarea
              name="story"
              rows={3}
              defaultValue={config.story}
              className="w-full rounded-lg border border-neutral-800 bg-neutral-900 p-3 text-sm text-white outline-none focus:border-purple-500"
            />
          </div>

          <div className="space-y-1">
            <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
              Impact Bullet Points (one per line)
            </label>
            <textarea
              name="impact_points"
              rows={4}
              defaultValue={config.impactPoints.join("\n")}
              className="w-full rounded-lg border border-neutral-800 bg-neutral-900 p-3 text-sm text-white outline-none focus:border-purple-500"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Goal / Highlight Line" name="goal_note" defaultValue={config.goalNote ?? ""} />
            <Field
              label="Transparency / Footer Note"
              name="transparency_note"
              defaultValue={config.transparencyNote ?? ""}
            />
          </div>

          <div className="flex justify-end">
            <Submit pending={copyPending}>Save Donate Page Copy</Submit>
          </div>
        </form>
      </Card>

      {/* Add / Edit Portal Modal */}
      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
          <div className="relative max-h-[90vh] w-full max-w-lg space-y-5 overflow-y-auto rounded-2xl border border-neutral-800 bg-neutral-950 p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <h2 className="text-lg font-bold text-white">
                {editingPortal ? `Edit ${editingPortal.label}` : "Add Donation Portal"}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setModalOpen(false);
                  setEditingPortal(null);
                }}
                className="rounded-full border border-neutral-800 p-1 text-neutral-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form action={portalAction} className="space-y-4">
              {editingPortal ? <input type="hidden" name="id" value={editingPortal.id} /> : null}
              {editingPortal?.qrImageUrl ? (
                <input type="hidden" name="existing_qr_url" value={editingPortal.qrImageUrl} />
              ) : null}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                    Platform
                  </label>
                  <select
                    name="platform"
                    defaultValue={editingPortal?.platform ?? "cashapp"}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-purple-500"
                  >
                    {(Object.keys(DONATION_PLATFORM_LABELS) as DonationPlatform[]).map((key) => (
                      <option key={key} value={key}>
                        {DONATION_PLATFORM_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </div>

                <Field
                  label="Display Label *"
                  name="label"
                  required
                  defaultValue={editingPortal?.label ?? ""}
                  placeholder="e.g. Cash App"
                />
              </div>

              <Field
                label="Direct Donation Link URL"
                name="url"
                type="url"
                defaultValue={editingPortal?.url ?? ""}
                placeholder="https://cash.app/$DenverSpotlight or https://paypal.me/..."
              />

              <Field
                label="Handle / Tag / Email (for easy Copy button)"
                name="handle"
                defaultValue={editingPortal?.handle ?? ""}
                placeholder="e.g. $DenverSpotlight or @dnvrspotlight"
              />

              <Field
                label="Short Note (Optional)"
                name="note"
                defaultValue={editingPortal?.note ?? ""}
                placeholder="e.g. Instant zero-fee artist support"
              />

              <div className="space-y-1">
                <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                  QR Code Image (Optional Upload)
                </label>
                <input
                  type="file"
                  name="qr_file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-neutral-300 file:mr-3 file:rounded file:border-0 file:bg-purple-600 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-white"
                />
              </div>

              <div className="flex items-center justify-between border-t border-neutral-800 pt-3">
                <Submit pending={portalPending}>
                  {editingPortal ? "Save Portal" : "Add Donation Portal"}
                </Submit>
                <button
                  type="button"
                  onClick={() => {
                    setModalOpen(false);
                    setEditingPortal(null);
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
