import { requireStaff } from "@/lib/server/auth";
import { getSupabaseUser } from "@/lib/server/supabase-user";
import { Card } from "@/components/backstage/ui";

/**
 * Backstage dashboard. Every read goes through the signed-in staff session,
 * so RLS decides what each role can see: owner/committee get the voting
 * numbers; editors/media get the overview only.
 */

export const dynamic = "force-dynamic";

const TZ = "America/Denver";

/** ISO timestamp for local midnight today in Denver. */
function denverMidnightIso(): string {
  const now = new Date();
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const offset =
    new Intl.DateTimeFormat("en-US", { timeZone: TZ, timeZoneName: "longOffset" })
      .formatToParts(now)
      .find((p) => p.type === "timeZoneName")
      ?.value.replace("GMT", "") || "-07:00";
  return new Date(`${ymd}T00:00:00${offset}`).toISOString();
}

function fmtTime(iso: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone: TZ, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
}

function currentMSTTime() {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZoneName: "short",
  }).format(new Date());
}

function maskEmail(e: string | null | undefined) {
  if (!e) return "—";
  const [local, domain] = e.split("@");
  if (!domain) return "•••";
  return `${local!.slice(0, 2)}•••@${domain}`;
}

function Tile({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-4">
      <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-neutral-500">{label}</div>
      <div className="mt-2 text-3xl font-semibold text-white tabular-nums">{value}</div>
      {sub ? <div className="mt-1 text-xs text-neutral-500">{sub}</div> : null}
    </div>
  );
}

interface TallyRow {
  category_id: string;
  category_name: string;
  category_sort_order: number;
  finalist_id: string;
  display_name: string;
  subtitle: string | null;
  votes: number;
  valid_votes: number;
}

export default async function BackstageDashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const staff = await requireStaff("overview");
  const { denied } = await searchParams;
  const supabase = (await getSupabaseUser())!;
  const canSeeVotes = staff.role === "owner" || staff.role === "committee";

  const { data: seasons } = await supabase.from("seasons").select("id, name, year, status, voting_close_at").order("year", { ascending: false });
  const season = seasons?.find((s) => s.status === "voting") ?? seasons?.[0] ?? null;

  if (!canSeeVotes || !season) {
    return (
      <div className="space-y-6">
        {denied ? <p className="rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm">You don&apos;t have access to that area.</p> : null}
        <h1 className="text-2xl font-semibold text-white">Welcome{staff.displayName ? `, ${staff.displayName}` : ""}</h1>
        <Card title="Overview">
          <p className="text-sm text-neutral-400">
            {!season ? "No awards season has been set up yet." : "Voting numbers are visible to owners and the committee."}
          </p>
        </Card>
      </div>
    );
  }

  const today = denverMidnightIso();
  const [ballotsRes, votesTotal, votesToday, codesSent, codesConfirmed, talliesRes, flaggedRes, performerRes] = await Promise.all([
    supabase.from("award_ballots").select("id, participant_id, ip_hash, pick_count, created_at").eq("season_id", season.id).order("created_at", { ascending: false }).limit(10000),
    supabase.from("award_votes").select("id", { count: "exact", head: true }).eq("season_id", season.id),
    supabase.from("award_votes").select("id", { count: "exact", head: true }).eq("season_id", season.id).gte("created_at", today),
    supabase.from("verification_codes").select("id", { count: "exact", head: true }).eq("purpose", "vote"),
    supabase.from("verification_codes").select("id", { count: "exact", head: true }).eq("purpose", "vote").not("consumed_at", "is", null),
    supabase.from("award_tallies").select("category_id, category_name, category_sort_order, finalist_id, display_name, subtitle, votes, valid_votes").eq("season_id", season.id),
    supabase.from("participants").select("id, email, display_name, flags").neq("flags", "{}").limit(50),
    supabase.from("nominations").select("id", { count: "exact", head: true }).like("public_note", "%[PERFORMANCE REQUESTED]%"),
  ]);

  const ballots = ballotsRes.data ?? [];
  const uniqueVoters = new Set(ballots.map((b) => b.participant_id)).size;
  const recent = ballots.slice(0, 25);

  // Participants for the recent list (masked emails).
  const ids = [...new Set(recent.map((b) => b.participant_id))];
  const { data: people } = ids.length
    ? await supabase.from("participants").select("id, email, display_name").in("id", ids)
    : { data: [] as { id: string; email: string; display_name: string | null }[] };
  const personById = new Map((people ?? []).map((p) => [p.id, p]));

  // Integrity hint: many different voters from one network.
  const byIp = new Map<string, Set<string>>();
  for (const b of ballots) {
    if (!b.ip_hash) continue;
    const set = byIp.get(b.ip_hash) ?? new Set<string>();
    set.add(b.participant_id);
    byIp.set(b.ip_hash, set);
  }
  const clusters = [...byIp.entries()]
    .map(([ip, voters]) => ({ ip, voters: voters.size }))
    .filter((c) => c.voters >= 3)
    .sort((a, b) => b.voters - a.voters)
    .slice(0, 10);

  // Tallies grouped by category.
  const tallies = (talliesRes.data ?? []) as TallyRow[];
  const cats = new Map<string, { name: string; sort: number; rows: TallyRow[] }>();
  for (const t of tallies) {
    const c = cats.get(t.category_id) ?? { name: t.category_name, sort: t.category_sort_order, rows: [] };
    c.rows.push(t);
    cats.set(t.category_id, c);
  }
  const categories = [...cats.values()].sort((a, b) => a.sort - b.sort);
  for (const c of categories) c.rows.sort((a, b) => b.valid_votes - a.valid_votes || a.display_name.localeCompare(b.display_name));

  const errors = [ballotsRes, talliesRes].map((r) => r.error?.message).filter(Boolean);

  return (
    <div className="space-y-8">
      {denied ? <p className="rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm">You don&apos;t have access to that area.</p> : null}
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold text-white">{season.name}</h1>
          <p className="text-sm text-neutral-400">
            Status: <span className="uppercase tracking-wide">{season.status}</span>
            {season.voting_close_at ? ` · voting closes ${fmtTime(season.voting_close_at)}` : ""}
          </p>
        </div>
        <div className="text-right">
          <p className="font-mono text-sm font-bold text-purple-400">
            {currentMSTTime()}
          </p>
          <p className="text-[11px] text-neutral-500 font-mono">Denver MST · Live</p>
        </div>
      </div>

      {errors.length ? <p className="rounded-md border border-red-900 bg-red-950/60 px-3 py-2 text-sm text-red-200">Some data failed to load: {errors.join("; ")}</p> : null}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Tile label="Ballots" value={ballots.length} sub={`${votesTotal.count ?? 0} total picks`} />
        <Tile label="Unique voters" value={uniqueVoters} />
        <Tile label="Picks today" value={votesToday.count ?? 0} />
        <Tile
          label="Codes confirmed"
          value={`${codesConfirmed.count ?? 0}/${codesSent.count ?? 0}`}
          sub={codesSent.count ? `${Math.round(((codesConfirmed.count ?? 0) / codesSent.count) * 100)}% of vote codes sent` : "vote codes sent"}
        />
        <Tile label="Performer Submissions" value={performerRes.count ?? 0} sub="Live showcase requests" />
      </div>

      <Card title="Tallies by category">
        {categories.length === 0 ? (
          <p className="text-sm text-neutral-400">No finalists yet.</p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {categories.map((c) => {
              const total = c.rows.reduce((n, r) => n + r.valid_votes, 0);
              return (
                <div key={c.name}>
                  <h3 className="mb-2 flex justify-between text-sm font-medium text-white">
                    <span>{c.name}</span>
                    <span className="tabular-nums text-neutral-500">{total} vote{total === 1 ? "" : "s"}</span>
                  </h3>
                  <table className="w-full text-sm">
                    <tbody>
                      {c.rows.map((r) => {
                        const pct = total ? Math.round((r.valid_votes / total) * 100) : 0;
                        return (
                          <tr key={r.finalist_id} className="border-t border-neutral-900">
                            <td className="py-1.5 pr-2">
                              <div className="text-neutral-200">{r.display_name}</div>
                              <div className="mt-1 h-1 rounded bg-neutral-900">
                                <div className="h-1 rounded bg-neutral-400" style={{ width: `${pct}%` }} />
                              </div>
                            </td>
                            <td className="w-16 py-1.5 text-right tabular-nums text-neutral-300">{r.valid_votes}</td>
                            <td className="w-12 py-1.5 text-right tabular-nums text-neutral-500">{pct}%</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {c.rows.some((r) => r.votes !== r.valid_votes) ? (
                    <p className="mt-1 text-xs text-amber-400">Some votes excluded (blocked voters).</p>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Latest ballots" className="lg:col-span-2">
          {recent.length === 0 ? (
            <p className="text-sm text-neutral-400">No ballots yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-neutral-500">
                <tr>
                  <th className="pb-2 font-normal">When</th>
                  <th className="pb-2 font-normal">Voter</th>
                  <th className="pb-2 text-right font-normal">Picks</th>
                  <th className="pb-2 text-right font-normal">Receipt</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((b) => {
                  const p = personById.get(b.participant_id);
                  return (
                    <tr key={b.id} className="border-t border-neutral-900">
                      <td className="py-1.5 text-neutral-400">{fmtTime(b.created_at)}</td>
                      <td className="py-1.5">
                        <span className="text-neutral-200">{p?.display_name ?? "—"}</span>{" "}
                        <span className="text-neutral-500">{maskEmail(p?.email)}</span>
                      </td>
                      <td className="py-1.5 text-right tabular-nums">{b.pick_count}</td>
                      <td className="py-1.5 text-right font-mono text-xs text-neutral-500">{String(b.id).slice(0, 8).toUpperCase()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Card>

        <Card title="Integrity hints">
          <div className="space-y-4 text-sm">
            <div>
              <h3 className="mb-1 text-neutral-300">Shared networks</h3>
              {clusters.length === 0 ? (
                <p className="text-neutral-500">No network with 3+ voters.</p>
              ) : (
                <ul className="space-y-1">
                  {clusters.map((c) => (
                    <li key={c.ip} className="flex justify-between">
                      <span className="font-mono text-xs text-neutral-500">net {c.ip.slice(0, 8)}</span>
                      <span className="tabular-nums">{c.voters} voters</span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-1 text-xs text-neutral-600">Venues and campuses share one IP, so this is a hint, not proof.</p>
            </div>
            <div>
              <h3 className="mb-1 text-neutral-300">Flagged voters</h3>
              {(flaggedRes.data ?? []).length === 0 ? (
                <p className="text-neutral-500">None.</p>
              ) : (
                <ul className="space-y-1">
                  {(flaggedRes.data ?? []).map((p) => (
                    <li key={p.id} className="flex justify-between gap-2">
                      <span>{p.display_name ?? maskEmail(p.email)}</span>
                      <span className="text-xs text-amber-400">{(p.flags as string[]).join(", ")}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
