#!/usr/bin/env node
/**
 * Create (or promote) a Backstage OWNER with an email + password.
 *
 * Usage (from app/):
 *   node --env-file=.env.development.local scripts/create-owner.mjs you@example.com 'a-strong-password' "Your Name"
 *
 * Uses the SERVICE ROLE key from the env file, so it targets whichever
 * Supabase project that file points at (local while we test; live later).
 * Idempotent: if the user exists, it resets the password and makes them owner.
 */
import { createClient } from "@supabase/supabase-js";

const [email, password, name] = process.argv.slice(2);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ORG_SLUG = process.env.ORG_SLUG || "denver-spotlight";

if (!email || !password) {
  console.error("Usage: node --env-file=<env file> scripts/create-owner.mjs <email> <password> [name]");
  process.exit(1);
}
if (password.length < 10 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
  console.error("Password must be at least 10 characters with letters and a number.");
  process.exit(1);
}
if (!url || !key) {
  console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set (use --env-file).");
  process.exit(1);
}

const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const host = new URL(url).host;
console.log(`→ Supabase: ${host}`);

const { data: orgRow, error: orgErr } = await admin.from("organizations").select("id").eq("slug", ORG_SLUG).maybeSingle();
if (orgErr || !orgRow) {
  console.error(`Organization "${ORG_SLUG}" not found:`, orgErr?.message ?? "missing row");
  process.exit(1);
}

async function findUser(target) {
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const hit = data.users.find((u) => u.email?.toLowerCase() === target.toLowerCase());
    if (hit || data.users.length < 200) return hit ?? null;
  }
  return null;
}

let user = await findUser(email);
if (user) {
  const { error } = await admin.auth.admin.updateUserById(user.id, { password, email_confirm: true });
  if (error) throw error;
  console.log(`✓ Existing user ${email}: password updated`);
} else {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: name ? { display_name: name } : {},
  });
  if (error) throw error;
  user = data.user;
  console.log(`✓ Created user ${email}`);
}

const { error: profErr } = await admin
  .from("profiles")
  .upsert({ id: user.id, org_id: orgRow.id, role: "owner", ...(name ? { display_name: name } : {}) }, { onConflict: "id" });
if (profErr) {
  console.error("Could not set owner role:", profErr.message);
  process.exit(1);
}
await admin.rpc("write_audit", {
  p_org: orgRow.id,
  p_actor_type: "system",
  p_actor_id: null,
  p_action: "staff.owner_created",
  p_entity: "profiles",
  p_entity_id: user.id,
  p_before: null,
  p_after: { via: "scripts/create-owner.mjs" },
  p_ip_hash: null,
});
console.log(`✓ ${email} is an OWNER of ${ORG_SLUG}. Sign in at /backstage/login`);
