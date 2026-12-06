import "server-only";
import { hmac, normalizeEmail } from "@/lib/server/crypto";
import { env } from "@/lib/server/env";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import type { StaffUser } from "@/lib/server/auth";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ChorusMessageRole = "user" | "assistant" | "system" | "dev_request" | "editorial";
export type ChorusMessageKind =
  | "chat"
  | "dev_request_draft"
  | "dev_request_sent"
  | "editorial_improve"
  | "screen_explain";

export interface RecordChorusTurnInput {
  staff: StaffUser;
  conversationId?: string | null;
  surface?: string;
  screenPath?: string | null;
  screenName?: string | null;
  title?: string | null;
  messages: Array<{
    role: ChorusMessageRole;
    kind: ChorusMessageKind;
    content: string;
    model?: string | null;
    metadata?: Record<string, unknown>;
  }>;
  conversationMetadata?: Record<string, unknown>;
}

/**
 * Records a Chorus interaction into the private longitudinal training archive
 * (`chorus_conversations` + `chorus_messages`) via the server-only service role.
 *
 * Best-effort and non-throwing so Chorus UI never fails if DB is unavailable.
 * Returns the persisted conversation UUID so subsequent turns attach to the
 * same longitudinal thread.
 */
export async function recordChorusTurn(input: RecordChorusTurnInput): Promise<string | null> {
  const admin = getSupabaseAdmin();
  if (!admin || input.messages.length === 0) return null;

  try {
    const emailHash = input.staff.email
      ? hmac("email", normalizeEmail(input.staff.email))
      : null;

    let convId =
      input.conversationId && UUID_RE.test(input.conversationId)
        ? input.conversationId
        : null;

    const nowIso = new Date().toISOString();
    const derivedTitle =
      (input.title?.trim() ||
        input.messages.find((m) => m.role === "user" || m.role === "dev_request")?.content.trim() ||
        input.screenName ||
        "Chorus Session").slice(0, 120);

    if (convId) {
      // Confirm conversation exists and belongs to this org; if not, create it.
      const { data: existing } = await admin
        .from("chorus_conversations")
        .select("id")
        .eq("id", convId)
        .eq("org_id", input.staff.orgId)
        .maybeSingle();

      if (existing) {
        await admin
          .from("chorus_conversations")
          .update({
            screen_path: input.screenPath ?? undefined,
            screen_name: input.screenName ?? undefined,
            updated_at: nowIso,
          })
          .eq("id", convId)
          .eq("org_id", input.staff.orgId);
      } else {
        convId = null;
      }
    }

    if (!convId) {
      const newId = crypto.randomUUID();
      const { error: convErr } = await admin.from("chorus_conversations").insert({
        id: newId,
        org_id: input.staff.orgId,
        user_id: input.staff.userId,
        user_role: input.staff.role,
        user_email_hash: emailHash,
        user_display_name: input.staff.displayName || null,
        surface: input.surface || "backstage",
        screen_path: input.screenPath || null,
        screen_name: input.screenName || null,
        title: derivedTitle,
        metadata: input.conversationMetadata ?? {},
        created_at: nowIso,
        updated_at: nowIso,
      });

      if (convErr) {
        console.error("[chorus-archive] conversation insert failed:", convErr.message);
        return null;
      }
      convId = newId;
    }

    const rows = input.messages.map((m) => ({
      org_id: input.staff.orgId,
      conversation_id: convId,
      user_id: input.staff.userId,
      role: m.role,
      kind: m.kind,
      content: m.content,
      model: m.model ?? env.geminiModel,
      screen_path: input.screenPath || null,
      metadata: m.metadata ?? {},
    }));

    const { error: msgErr } = await admin.from("chorus_messages").insert(rows);
    if (msgErr) {
      console.error("[chorus-archive] messages insert failed:", msgErr.message);
    }

    return convId;
  } catch (err) {
    console.error("[chorus-archive] unexpected recording error:", err);
    return null;
  }
}

export interface ChorusArchiveConversationRow {
  id: string;
  user_id: string | null;
  user_role: string | null;
  user_email_hash: string | null;
  user_display_name: string | null;
  surface: string;
  screen_path: string | null;
  screen_name: string | null;
  title: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface ChorusArchiveMessageRow {
  id: string;
  conversation_id: string;
  user_id: string | null;
  role: string;
  kind: string;
  content: string;
  model: string | null;
  screen_path: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface InquiryArchiveRow {
  id: string;
  created_at: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  organization: string | null;
  interest_type: string | null;
  message: string | null;
  status: string | null;
  source_page: string | null;
  consent_to_contact: boolean | null;
}

const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE_PATTERN = /(?:\+?1[-.\s]?)?(?:\(\d{3}\)|\d{3})[-.\s]?\d{3}[-.\s]?\d{4}/g;

function redactInlinePii(text: string | null | undefined): string {
  if (!text) return "";
  return text
    .replace(EMAIL_PATTERN, "[REDACTED_EMAIL]")
    .replace(PHONE_PATTERN, "[REDACTED_PHONE]");
}

export interface ChorusExportBundle {
  schema_version: "chorus-dia-v1";
  exported_at: string;
  org_id: string;
  pii_redacted: boolean;
  counts: {
    conversations: number;
    messages: number;
    dev_requests: number;
    inquiries: number;
  };
  conversations: Array<{
    id: string;
    surface: string;
    user_role: string | null;
    user_hash: string | null;
    user_display_name?: string | null;
    screen_path: string | null;
    screen_name: string | null;
    title: string | null;
    created_at: string;
    updated_at: string;
    messages: Array<{
      id: string;
      role: string;
      kind: string;
      content: string;
      model: string | null;
      screen_path: string | null;
      metadata: Record<string, unknown>;
      created_at: string;
    }>;
  }>;
  inquiries: Array<{
    id: string;
    created_at: string;
    interest_type: string | null;
    status: string | null;
    source_page: string | null;
    organization: string | null;
    user_hash: string | null;
    name?: string | null;
    email?: string | null;
    phone?: string | null;
    message: string;
  }>;
}

/**
 * Fetches the longitudinal Chorus + Inquiries dataset for owner-only DIA export.
 */
export async function buildChorusTrainingExport(options: {
  orgId: string;
  redactPii: boolean;
  includeInquiries?: boolean;
}): Promise<ChorusExportBundle> {
  const admin = getSupabaseAdmin();
  const includeInquiries = options.includeInquiries ?? true;

  if (!admin) {
    return {
      schema_version: "chorus-dia-v1",
      exported_at: new Date().toISOString(),
      org_id: options.orgId,
      pii_redacted: options.redactPii,
      counts: { conversations: 0, messages: 0, dev_requests: 0, inquiries: 0 },
      conversations: [],
      inquiries: [],
    };
  }

  const [{ data: convRows }, { data: msgRows }, inqRes] = await Promise.all([
    admin
      .from("chorus_conversations")
      .select(
        "id, user_id, user_role, user_email_hash, user_display_name, surface, screen_path, screen_name, title, metadata, created_at, updated_at",
      )
      .eq("org_id", options.orgId)
      .order("updated_at", { ascending: false })
      .limit(2000),
    admin
      .from("chorus_messages")
      .select(
        "id, conversation_id, user_id, role, kind, content, model, screen_path, metadata, created_at",
      )
      .eq("org_id", options.orgId)
      .order("created_at", { ascending: true })
      .limit(15000),
    includeInquiries
      ? admin
          .from("inquiries")
          .select(
            "id, created_at, name, email, phone, organization, interest_type, message, status, source_page, consent_to_contact",
          )
          .order("created_at", { ascending: false })
          .limit(5000)
      : Promise.resolve({ data: [] as InquiryArchiveRow[] }),
  ]);

  const conversations = (convRows ?? []) as ChorusArchiveConversationRow[];
  const messages = (msgRows ?? []) as ChorusArchiveMessageRow[];
  const inquiries = ((inqRes?.data ?? []) as InquiryArchiveRow[]);

  const msgsByConv = new Map<string, ChorusArchiveMessageRow[]>();
  for (const m of messages) {
    const bucket = msgsByConv.get(m.conversation_id) ?? [];
    bucket.push(m);
    msgsByConv.set(m.conversation_id, bucket);
  }

  const formattedConversations = conversations.map((c) => {
    const threadMsgs = (msgsByConv.get(c.id) ?? []).map((m) => ({
      id: m.id,
      role: m.role,
      kind: m.kind,
      content: options.redactPii ? redactInlinePii(m.content) : m.content,
      model: m.model,
      screen_path: m.screen_path,
      metadata: m.metadata ?? {},
      created_at: m.created_at,
    }));

    return {
      id: c.id,
      surface: c.surface,
      user_role: c.user_role,
      user_hash: c.user_email_hash || (c.user_id ? hmac("user", c.user_id) : null),
      ...(options.redactPii ? {} : { user_display_name: c.user_display_name }),
      screen_path: c.screen_path,
      screen_name: c.screen_name,
      title: options.redactPii ? redactInlinePii(c.title) : c.title,
      created_at: c.created_at,
      updated_at: c.updated_at,
      messages: threadMsgs,
    };
  });

  const formattedInquiries = inquiries.map((inq) => ({
    id: inq.id,
    created_at: inq.created_at,
    interest_type: inq.interest_type,
    status: inq.status,
    source_page: inq.source_page,
    organization: inq.organization,
    user_hash: inq.email ? hmac("email", normalizeEmail(inq.email)) : null,
    ...(options.redactPii
      ? {}
      : {
          name: inq.name,
          email: inq.email,
          phone: inq.phone,
        }),
    message: options.redactPii ? redactInlinePii(inq.message) : inq.message || "",
  }));

  const devRequestCount =
    messages.filter((m) => m.kind === "dev_request_sent").length +
    inquiries.filter((i) => i.interest_type === "dev_request").length;

  return {
    schema_version: "chorus-dia-v1",
    exported_at: new Date().toISOString(),
    org_id: options.orgId,
    pii_redacted: options.redactPii,
    counts: {
      conversations: formattedConversations.length,
      messages: messages.length,
      dev_requests: devRequestCount,
      inquiries: formattedInquiries.length,
    },
    conversations: formattedConversations,
    inquiries: formattedInquiries,
  };
}

/**
 * Serializes a ChorusExportBundle into fine-tuning / RAG-ready JSONL
 * (one structured JSON record per line).
 */
export function formatChorusExportAsJsonl(bundle: ChorusExportBundle): string {
  const lines: string[] = [];

  for (const conv of bundle.conversations) {
    lines.push(
      JSON.stringify({
        schema_version: bundle.schema_version,
        record_type: "chorus_conversation",
        org_id: bundle.org_id,
        conversation_id: conv.id,
        surface: conv.surface,
        user_role: conv.user_role,
        user_hash: conv.user_hash,
        screen_path: conv.screen_path,
        screen_name: conv.screen_name,
        created_at: conv.created_at,
        updated_at: conv.updated_at,
        messages: conv.messages.map((m) => ({
          role: m.role === "assistant" ? "assistant" : "user",
          kind: m.kind,
          content: m.content,
          model: m.model,
          timestamp: m.created_at,
        })),
      }),
    );
  }

  for (const inq of bundle.inquiries) {
    lines.push(
      JSON.stringify({
        schema_version: bundle.schema_version,
        record_type: inq.interest_type === "dev_request" ? "chorus_dev_request" : "user_inquiry",
        org_id: bundle.org_id,
        inquiry_id: inq.id,
        interest_type: inq.interest_type,
        status: inq.status,
        source_page: inq.source_page,
        organization: inq.organization,
        user_hash: inq.user_hash,
        created_at: inq.created_at,
        content: inq.message,
      }),
    );
  }

  return lines.join("\n") + (lines.length > 0 ? "\n" : "");
}
