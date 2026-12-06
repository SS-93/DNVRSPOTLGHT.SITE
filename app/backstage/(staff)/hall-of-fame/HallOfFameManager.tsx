"use client";

import { useActionState, useState } from "react";
import { Plus, X, Award, CheckCircle2, Clock, Trash2, Send, ExternalLink } from "lucide-react";
import {
  inviteHofArtistAction,
  approveHofInducteeAction,
  deleteHofInducteeAction,
  type HallOfFameInductee,
  type HofActionState,
} from "@/lib/actions/hall-of-fame";
import { Alert, Card, Field, Submit } from "@/components/backstage/ui";
import EditorialImproveButton from "@/components/backstage/EditorialImproveButton";

export default function HallOfFameManager({ inductees }: { inductees: HallOfFameInductee[] }) {
  const [inviteState, inviteAction, invitePending] = useActionState<HofActionState, FormData>(inviteHofArtistAction, {});
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [reviewingItem, setReviewingItem] = useState<HallOfFameInductee | null>(null);
  const [editedBio, setEditedBio] = useState("");

  const pendingReview = inductees.filter((i) => i.status === "pending_review");
  const published = inductees.filter((i) => i.status === "published");
  const invited = inductees.filter((i) => i.status === "invited");

  const openReview = (item: HallOfFameInductee) => {
    setReviewingItem(item);
    setEditedBio(item.bio ?? "");
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Hall of Fame &amp; Past Winners</h1>
          <p className="text-sm text-neutral-400">
            Invite award-winning artists, review self-submitted bios with Chorus AI, and curate the permanent public archive.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsInviteOpen(true)}
          className="inline-flex items-center gap-1.5 rounded bg-purple-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow hover:bg-purple-500"
        >
          <Plus className="h-3.5 w-3.5" />
          Invite Hall of Fame Artist
        </button>
      </div>

      {inviteState.message ? <Alert tone="success">{inviteState.message}</Alert> : null}
      {inviteState.inviteLink ? (
        <div className="rounded-lg border border-purple-500/40 bg-purple-950/30 p-3 text-xs text-purple-200 flex items-center justify-between">
          <span className="font-mono truncate mr-2">Artist Portal Link: {inviteState.inviteLink}</span>
          <button
            type="button"
            onClick={() => navigator.clipboard.writeText(inviteState.inviteLink!)}
            className="rounded bg-purple-600 px-2 py-1 text-[11px] font-bold text-white shrink-0 hover:bg-purple-500"
          >
            Copy Link
          </button>
        </div>
      ) : null}

      {/* Pending Reviews Queue */}
      {pendingReview.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" />
            </span>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-amber-300">
              Pending Artist Bio Submissions ({pendingReview.length})
            </h2>
          </div>

          <div className="grid gap-4">
            {pendingReview.map((item) => (
              <Card key={item.id} className="border-amber-500/30 bg-amber-950/10">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    {item.portraitUrl ? (
                      <img
                        src={item.portraitUrl}
                        alt={item.artistName}
                        className="h-16 w-16 rounded-full object-cover border border-amber-500/50"
                      />
                    ) : (
                      <div className="h-16 w-16 rounded-full bg-neutral-800 flex items-center justify-center font-bold text-white">
                        {item.artistName.slice(0, 2)}
                      </div>
                    )}
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-white text-base">{item.artistName}</h3>
                        <span className="rounded bg-amber-950 px-2 py-0.5 font-mono text-[10px] text-amber-300 border border-amber-800">
                          Bio Submitted
                        </span>
                      </div>
                      <p className="text-xs text-neutral-400 font-mono">
                        {item.categoryName} · {item.year}
                      </p>
                      <p className="text-xs text-neutral-300 line-clamp-2 max-w-xl">{item.bio}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openReview(item)}
                    className="rounded bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white shadow hover:bg-purple-500"
                  >
                    Review with Chorus AI &rarr;
                  </button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Published Archive */}
      <div className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-400">
          Published Hall of Fame ({published.length})
        </h2>

        {published.length === 0 ? (
          <Card>
            <div className="py-12 text-center text-neutral-500 space-y-1">
              <Award className="h-8 w-8 text-neutral-600 mx-auto" />
              <p>No Hall of Fame inductees published yet.</p>
              <p className="text-xs">Invite an artist above to begin building the archive.</p>
            </div>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {published.map((item) => (
              <Card key={item.id} className="space-y-3">
                <div className="flex items-center gap-3">
                  {item.portraitUrl ? (
                    <img
                      src={item.portraitUrl}
                      alt={item.artistName}
                      className="h-12 w-12 rounded-full object-cover border border-purple-500"
                    />
                  ) : (
                    <div className="h-12 w-12 rounded-full bg-neutral-800 flex items-center justify-center font-bold text-white">
                      {item.artistName.slice(0, 2)}
                    </div>
                  )}
                  <div>
                    <h3 className="font-bold text-white text-sm">{item.artistName}</h3>
                    <p className="text-xs text-purple-400 font-mono">
                      {item.categoryName} · {item.year}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-neutral-400 line-clamp-2">{item.bio}</p>

                <div className="pt-2 border-t border-neutral-900 flex justify-between items-center text-xs">
                  <span className="text-[11px] text-emerald-400 font-mono flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Live on Site
                  </span>
                  <form action={deleteHofInducteeAction}>
                    <input type="hidden" name="id" value={item.id} />
                    <button
                      type="submit"
                      className="text-neutral-500 hover:text-red-400"
                      onClick={(e) => {
                        if (!confirm(`Remove ${item.artistName} from the Hall of Fame?`)) e.preventDefault();
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </form>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Review & Chorus AI Modal */}
      {reviewingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="relative w-full max-w-2xl rounded-2xl border border-neutral-800 bg-neutral-950 p-6 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <div>
                <h2 className="text-lg font-bold text-white">Review Bio: {reviewingItem.artistName}</h2>
                <p className="text-xs text-purple-400 font-mono">
                  {reviewingItem.categoryName} ({reviewingItem.year})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewingItem(null)}
                className="rounded-full border border-neutral-800 p-1 text-neutral-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              action={async (fd) => {
                await approveHofInducteeAction(fd);
                setReviewingItem(null);
              }}
              className="space-y-4"
            >
              <input type="hidden" name="id" value={reviewingItem.id} />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-mono uppercase tracking-wider text-neutral-300 font-semibold">
                    Artist Bio (Submitted by Artist)
                  </label>
                  <EditorialImproveButton
                    getText={() => editedBio}
                    onApply={(improved) => setEditedBio(improved)}
                    context={`Artist biography for Denver Spotlight Hall of Fame: ${reviewingItem.artistName}, Winner of ${reviewingItem.categoryName}`}
                  />
                </div>
                <textarea
                  name="bio"
                  rows={6}
                  value={editedBio}
                  onChange={(e) => setEditedBio(e.target.value)}
                  className="w-full rounded-lg border border-neutral-800 bg-neutral-900 p-3 text-sm text-white outline-none focus:border-purple-400 leading-relaxed font-sans"
                />
              </div>

              <Field
                label="Winner Quote / Statement"
                name="quote"
                defaultValue={reviewingItem.quote ?? ""}
                placeholder='"Keep building the room you wish existed."'
              />

              <div className="pt-3 border-t border-neutral-800 flex justify-between items-center">
                <Submit>Approve &amp; Publish to Hall of Fame &rarr;</Submit>
                <button
                  type="button"
                  onClick={() => setReviewingItem(null)}
                  className="text-xs text-neutral-400 hover:text-white"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Invite Modal */}
      {isInviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-2xl border border-neutral-800 bg-neutral-950 p-6 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <h2 className="text-lg font-bold text-white">Invite Artist to Hall of Fame</h2>
              <button
                type="button"
                onClick={() => setIsInviteOpen(false)}
                className="rounded-full border border-neutral-800 p-1 text-neutral-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              action={async (fd) => {
                await inviteAction(fd);
                setIsInviteOpen(false);
              }}
              className="space-y-4"
            >
              <Field label="Artist or Collective Name" name="artist_name" placeholder="e.g. Maya Lin" required />
              <Field label="Artist Email (For Automated Invitation)" name="invite_email" type="email" placeholder="artist@example.com" />
              <Field label="Award Category Won" name="category_name" placeholder="e.g. Artist of the Year" required />

              <div className="grid grid-cols-2 gap-4">
                <Field label="Year Awarded" name="year" type="number" defaultValue={2026} />
                <Field label="Discipline" name="discipline" defaultValue="Music & Sound" />
              </div>

              <div className="pt-3 flex justify-between items-center">
                <Submit pending={invitePending}>Create &amp; Dispatch Invite</Submit>
                <button
                  type="button"
                  onClick={() => setIsInviteOpen(false)}
                  className="text-xs text-neutral-400 hover:text-white"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
