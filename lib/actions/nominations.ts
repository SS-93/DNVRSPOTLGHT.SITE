"use server";

import { revalidatePath } from "next/cache";
import { assertStaff } from "@/lib/server/auth";
import { getSupabaseUser } from "@/lib/server/supabase-user";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getFingerprint } from "@/lib/server/request";

export interface NominationActionState {
  error?: string;
  message?: string;
}

export async function updateNominationStatusAction(
  _prev: NominationActionState,
  fd: FormData
): Promise<NominationActionState> {
  const staff = await assertStaff("nominations");
  const id = String(fd.get("id") ?? "").trim();
  const status = String(fd.get("status") ?? "").trim();
  const staffNotes = String(fd.get("staff_notes") ?? "").trim();
  const publicNote = String(fd.get("public_note") ?? "").trim();

  const VALID_STATUSES = ["submitted", "under_review", "needs_info", "finalist", "rejected", "withdrawn"];
  if (!id || !VALID_STATUSES.includes(status)) {
    return { error: "Valid nomination ID and status required." };
  }

  const supabase = await getSupabaseUser();
  if (!supabase) return { error: "Database unavailable." };

  const { error } = await supabase
    .from("nominations")
    .update({
      status,
      staff_notes: staffNotes || null,
      public_note: publicNote || null,
      reviewed_by: staff.userId,
      reviewed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("org_id", staff.orgId);

  if (error) {
    console.error("[nominations] update failed:", error.message);
    return { error: "Failed to update nomination: " + error.message };
  }

  // Create timeline event
  await supabase.from("nomination_events").insert({
    org_id: staff.orgId,
    nomination_id: id,
    to_status: status,
    public_note: publicNote || null,
    actor_type: "staff",
  });

  const fp = await getFingerprint();
  const admin = getSupabaseAdmin();
  if (admin) {
    await admin.rpc("write_audit", {
      p_org: staff.orgId,
      p_actor_type: "staff",
      p_actor_id: staff.userId,
      p_action: "nomination.status_changed",
      p_entity: "nominations",
      p_entity_id: id,
      p_before: null,
      p_after: { status, staffNotes },
      p_ip_hash: fp.ipHash,
    });
  }

  revalidatePath("/backstage/nominations");
  return { message: "Nomination status updated to " + status };
}
