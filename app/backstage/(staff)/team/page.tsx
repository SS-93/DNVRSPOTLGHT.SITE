import { requireStaff } from "@/lib/server/auth";
import { getSupabaseUser } from "@/lib/server/supabase-user";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { revokeInviteAction, removeMemberAction } from "@/lib/actions/team";
import { Card } from "@/components/backstage/ui";
import { isInviteUsable } from "@/lib/server/staff";
import TeamInviteForm from "./TeamInviteForm";

export const dynamic = "force-dynamic";

function fmt(iso: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone: "America/Denver", month: "short", day: "numeric", year: "numeric" }).format(new Date(iso));
}

export default async function TeamPage() {
  const staff = await requireStaff("team");
  const supabase = (await getSupabaseUser())!;

  const [{ data: members }, { data: invites }] = await Promise.all([
    supabase.from("profiles").select("id, display_name, role, created_at").eq("org_id", staff.orgId).order("created_at"),
    supabase.from("staff_invites").select("id, email, role, expires_at, accepted_at, revoked_at, created_at").order("created_at", { ascending: false }).limit(50),
  ]);

  // Emails live in auth.users; owners may see their team's emails.
  const admin = getSupabaseAdmin();
  const emails = new Map<string, string>();
  if (admin && members?.length) {
    await Promise.all(
      members.map(async (m) => {
        const { data } = await admin.auth.admin.getUserById(m.id);
        if (data.user?.email) emails.set(m.id, data.user.email);
      }),
    );
  }

  const pending = (invites ?? []).filter(isInviteUsable);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white">Team</h1>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Members" className="lg:col-span-2">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-neutral-500">
              <tr>
                <th className="pb-2 font-normal">Name</th>
                <th className="pb-2 font-normal">Email</th>
                <th className="pb-2 font-normal">Role</th>
                <th className="pb-2" />
              </tr>
            </thead>
            <tbody>
              {(members ?? []).map((m) => (
                <tr key={m.id} className="border-t border-neutral-900">
                  <td className="py-2 text-neutral-200">{m.display_name ?? "—"}</td>
                  <td className="py-2 text-neutral-400">{emails.get(m.id) ?? "—"}</td>
                  <td className="py-2 uppercase tracking-wide text-neutral-400">{m.role}</td>
                  <td className="py-2 text-right">
                    {m.id === staff.userId ? (
                      <span className="text-xs text-neutral-600">you</span>
                    ) : (
                      <form action={removeMemberAction}>
                        <input type="hidden" name="id" value={m.id} />
                        <button type="submit" className="text-xs text-red-400 hover:text-red-300">Remove</button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <h3 className="mb-2 mt-8 font-mono text-xs uppercase tracking-[0.18em] text-neutral-400">Pending invites</h3>
          {pending.length === 0 ? (
            <p className="text-sm text-neutral-500">None.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {pending.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-2 border-t border-neutral-900 pt-2">
                  <span>
                    {i.email} <span className="uppercase tracking-wide text-neutral-500">· {i.role}</span>
                    <span className="block text-xs text-neutral-600">expires {fmt(i.expires_at)}</span>
                  </span>
                  <form action={revokeInviteAction}>
                    <input type="hidden" name="id" value={i.id} />
                    <button type="submit" className="text-xs text-red-400 hover:text-red-300">Revoke</button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Invite someone">
          <TeamInviteForm />
        </Card>
      </div>
    </div>
  );
}
