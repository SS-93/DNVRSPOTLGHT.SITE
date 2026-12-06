import { requireStaff } from "@/lib/server/auth";
import { getSupabaseUser } from "@/lib/server/supabase-user";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { revokeInviteAction, removeMemberAction, approveStaffSignupAction } from "@/lib/actions/team";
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

  const admin = getSupabaseAdmin();
  const [{ data: members }, { data: invites }, { data: unassigned }] = await Promise.all([
    supabase.from("profiles").select("id, display_name, role, created_at").eq("org_id", staff.orgId).order("created_at"),
    supabase.from("staff_invites").select("id, email, role, expires_at, accepted_at, revoked_at, created_at").order("created_at", { ascending: false }).limit(50),
    admin ? admin.from("profiles").select("id, display_name, role, org_id, created_at").is("role", null).order("created_at", { ascending: false }) : Promise.resolve({ data: [] }),
  ]);

  // Emails live in auth.users; owners may see their team's emails.
  const emails = new Map<string, string>();
  if (admin) {
    const allUsers = [...(members ?? []), ...(unassigned ?? [])];
    if (allUsers.length) {
      await Promise.all(
        allUsers.map(async (m) => {
          const { data } = await admin.auth.admin.getUserById(m.id);
          if (data.user?.email) emails.set(m.id, data.user.email);
        }),
      );
    }
  }

  const isDmsTest = emails.get(staff.userId)?.toLowerCase() === "dmstest49@gmail.com";
  const pending = (invites ?? []).filter(isInviteUsable);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white">Team</h1>
      <div className="grid gap-6 lg:grid-cols-3">
        {(unassigned ?? []).length > 0 ? (
          <Card title="Pending Signups Awaiting Approval" className="lg:col-span-2 border-purple-500/30">
            <p className="mb-4 text-xs text-neutral-400">
              The following users created Backstage accounts and are awaiting an organization role assignment.
            </p>
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-neutral-500">
                <tr>
                  <th className="pb-2 font-normal">Name</th>
                  <th className="pb-2 font-normal">Email</th>
                  <th className="pb-2 font-normal">Requested</th>
                  <th className="pb-2 font-normal">Assign Role</th>
                  <th className="pb-2" />
                </tr>
              </thead>
              <tbody>
                {(unassigned ?? []).map((u) => (
                  <tr key={u.id} className="border-t border-neutral-900">
                    <td className="py-2.5 text-neutral-200">{u.display_name ?? "—"}</td>
                    <td className="py-2.5 text-neutral-400">{emails.get(u.id) ?? "—"}</td>
                    <td className="py-2.5 text-xs text-neutral-500">{fmt(u.created_at)}</td>
                    <td className="py-2.5" colSpan={2}>
                      <form action={approveStaffSignupAction} className="flex items-center gap-2">
                        <input type="hidden" name="id" value={u.id} />
                        <select
                          name="role"
                          defaultValue="committee"
                          className="rounded border border-neutral-800 bg-neutral-900 px-2 py-1 text-xs text-white"
                        >
                          <option value="committee">Committee</option>
                          <option value="editor">Editor</option>
                          <option value="media">Media</option>
                          <option value="owner">Owner</option>
                        </select>
                        <button
                          type="submit"
                          className="rounded bg-purple-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-purple-500"
                        >
                          Approve
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        ) : null}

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
                    ) : isDmsTest ? (
                      <form action={removeMemberAction}>
                        <input type="hidden" name="id" value={m.id} />
                        <button type="submit" className="text-xs text-red-400 hover:text-red-300">Remove</button>
                      </form>
                    ) : null}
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
