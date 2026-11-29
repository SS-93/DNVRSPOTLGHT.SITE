import { createHash } from "node:crypto";
import Link from "next/link";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { findAuthUserByEmail, isInviteUsable } from "@/lib/server/staff";
import { Card } from "@/components/backstage/ui";
import InviteForm from "./InviteForm";

export default async function AcceptInvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const admin = getSupabaseAdmin();
  const tokenHash = createHash("sha256").update(token, "utf8").digest("hex");
  const { data: invite } = admin
    ? await admin.from("staff_invites").select("email, role, expires_at, accepted_at, revoked_at").eq("token_hash", tokenHash).maybeSingle()
    : { data: null };

  if (!invite || !isInviteUsable(invite)) {
    return (
      <Card title="Invite">
        <p className="text-sm text-neutral-300">This invite link is invalid, already used, or expired. Ask an owner to send a new one.</p>
        <Link href="/backstage/login" className="mt-4 inline-block text-sm text-neutral-400 hover:text-white">Go to sign in</Link>
      </Card>
    );
  }

  const hasAccount = Boolean(await findAuthUserByEmail(invite.email));
  return <InviteForm token={token} email={invite.email} role={invite.role} hasAccount={hasAccount} />;
}
