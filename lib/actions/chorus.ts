"use server";

import { assertStaff } from "@/lib/server/auth";
import { env } from "@/lib/server/env";
import { devRequestPlanEmail } from "@/lib/server/email-templates";
import {
  chatWithChorus,
  explainBackstageScreen,
  formatDevRequestPlan,
  improveEditorialText,
  type DevRequestCategory,
} from "@/lib/server/gemini";
import { sendEmail } from "@/lib/server/mailer";
import { getFingerprint } from "@/lib/server/request";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { recordChorusTurn } from "@/lib/server/chorus-archive";

export async function improveCopyAction(text: string, context?: string): Promise<{
  success: boolean;
  improvedText?: string;
  error?: string;
}> {
  const staff = await assertStaff("overview"); // Any staff role can use Chorus
  if (!text || text.trim().length === 0) {
    return { success: false, error: "No text provided to polish." };
  }
  const res = await improveEditorialText(text, context);
  if (res.success && res.improvedText) {
    await recordChorusTurn({
      staff,
      surface: "backstage",
      screenName: context || "Editorial Polish",
      title: `Editorial Polish: ${context || "Copy"}`,
      messages: [
        { role: "editorial", kind: "editorial_improve", content: text.trim(), metadata: { context: context || null } },
        { role: "assistant", kind: "editorial_improve", content: res.improvedText, metadata: { context: context || null } },
      ],
    });
  }
  return res;
}

export async function explainScreenAction(screenName: string, query?: string): Promise<{
  success: boolean;
  answer?: string;
  error?: string;
}> {
  const staff = await assertStaff("overview");
  const res = await explainBackstageScreen(screenName, query);
  if (res.success && res.answer) {
    await recordChorusTurn({
      staff,
      surface: "backstage",
      screenName,
      title: `Explain: ${screenName}`,
      messages: [
        { role: "user", kind: "screen_explain", content: query || `What can I do on ${screenName}?` },
        { role: "assistant", kind: "screen_explain", content: res.answer },
      ],
    });
  }
  return res;
}

export async function chatWithChorusAction(
  message: string,
  history: Array<{ role: "user" | "model"; text: string }>,
  screenName: string,
  options?: { conversationId?: string | null; pathname?: string | null },
): Promise<{ success: boolean; answer?: string; conversationId?: string | null; error?: string }> {
  const staff = await assertStaff("overview");
  if (!message || message.trim().length === 0) {
    return { success: false, error: "Empty message." };
  }
  const res = await chatWithChorus(message, history, screenName);
  const convId = await recordChorusTurn({
    staff,
    conversationId: options?.conversationId,
    surface: "backstage",
    screenPath: options?.pathname || null,
    screenName,
    messages: [
      { role: "user", kind: "chat", content: message.trim() },
      ...(res.success && res.answer
        ? [{ role: "assistant" as const, kind: "chat" as const, content: res.answer }]
        : []),
    ],
  });
  return { ...res, conversationId: convId };
}

export async function draftDevRequestPlanAction(input: {
  requestText: string;
  screenName: string;
  pathname: string;
  category?: DevRequestCategory;
  history?: Array<{ role: "user" | "model"; text: string }>;
}): Promise<{
  success: boolean;
  title?: string;
  priority?: string;
  markdownPlan?: string;
  error?: string;
}> {
  const staff = await assertStaff("overview");
  const requestText = input.requestText?.trim() || "";
  if (!requestText) {
    return { success: false, error: "Please describe the site update or issue first." };
  }

  const conversationSummary =
    input.history && input.history.length > 0
      ? input.history
          .slice(-8)
          .map((item) => {
            const label = item.role === "user" ? "Staff" : "Chorus";
            const snippet = item.text.trim().slice(0, 420);
            return `- ${label}: ${snippet}${item.text.trim().length > 420 ? "…" : ""}`;
          })
          .join("\n")
      : undefined;

  const result = await formatDevRequestPlan({
    requestText,
    screenName: input.screenName?.trim() || "Backstage",
    pathname: input.pathname?.trim() || "/backstage",
    requesterName: staff.displayName || staff.email || "Backstage Staff",
    requesterEmail: staff.email,
    requesterRole: staff.role,
    category: input.category ?? "feature",
    conversationSummary,
  });

  if (result.success && result.markdownPlan) {
    await recordChorusTurn({
      staff,
      surface: "backstage",
      screenPath: input.pathname?.trim() || "/backstage",
      screenName: input.screenName?.trim() || "Backstage",
      title: `Dev Draft: ${result.title || requestText.slice(0, 60)}`,
      messages: [
        {
          role: "dev_request",
          kind: "dev_request_draft",
          content: requestText,
          metadata: { category: input.category ?? "feature", priority: result.priority ?? null },
        },
        {
          role: "assistant",
          kind: "dev_request_draft",
          content: result.markdownPlan,
          metadata: { title: result.title ?? null, priority: result.priority ?? null },
        },
      ],
    });
  }

  return result;
}

export async function sendDevRequestPlanAction(input: {
  title: string;
  priority: string;
  category: string;
  rawRequest: string;
  markdownPlan: string;
  screenName: string;
  pathname: string;
  conversationId?: string | null;
}): Promise<{
  success: boolean;
  sentTo?: string;
  persisted?: boolean;
  emailed?: boolean;
  error?: string;
}> {
  const staff = await assertStaff("overview");

  const title = input.title?.trim();
  const markdownPlan = input.markdownPlan?.trim();
  const rawRequest = input.rawRequest?.trim() || title || "";
  const priority = input.priority?.trim() || "P2 — Normal";
  const category = input.category?.trim() || "feature";
  const screenName = input.screenName?.trim() || "Backstage";
  const pathname = input.pathname?.trim() || "/backstage";

  if (!title) {
    return { success: false, error: "Please provide a concise title for the dev request." };
  }
  if (!markdownPlan) {
    return { success: false, error: "Formatted update plan cannot be empty." };
  }

  const requesterName = staff.displayName || staff.email || "Staff";
  const requesterEmail = staff.email;
  const sentTo = env.devInboxEmail;

  let persisted = false;
  let inquiryId: string | null = null;
  let persistError: string | null = null;

  const admin = getSupabaseAdmin();
  if (admin) {
    try {
      const { data: inserted, error: insertErr } = await admin
        .from("inquiries")
        .insert({
          name: requesterName,
          email: requesterEmail || "backstage@denverspotlight.org",
          organization: staff.role,
          interest_type: "dev_request",
          message: markdownPlan,
          source_page: pathname,
          status: "new",
          consent_to_contact: true,
        })
        .select("id")
        .maybeSingle();

      if (insertErr) {
        persistError = insertErr.message;
        console.error("[chorus] dev_request inquiry insert error:", insertErr.message);
      } else {
        persisted = true;
        inquiryId = (inserted?.id as string | undefined) ?? null;
      }
    } catch (err: unknown) {
      persistError = err instanceof Error ? err.message : "Database error while logging dev request.";
      console.error("[chorus] dev_request inquiry insert threw:", err);
    }
  }

  let emailed = false;
  let emailError: string | null = null;
  try {
    const rendered = devRequestPlanEmail({
      title,
      priority,
      category,
      requesterName,
      requesterEmail,
      requesterRole: staff.role,
      screenName,
      pathname,
      rawRequest,
      markdownPlan,
    });
    const res = await sendEmail({
      to: sentTo,
      ...rendered,
      replyTo: requesterEmail || undefined,
    });
    emailed = res.sent;
  } catch (err: unknown) {
    emailError = err instanceof Error ? err.message : "Failed to email developer inbox.";
    console.error("[chorus] dev_request email error:", err);
  }

  if (admin) {
    try {
      const fp = await getFingerprint();
      await admin.rpc("write_audit", {
        p_org: staff.orgId,
        p_actor_type: "staff",
        p_actor_id: staff.userId,
        p_action: "chorus.dev_request_sent",
        p_entity: "inquiries",
        p_entity_id: inquiryId,
        p_before: null,
        p_after: {
          title,
          priority,
          category,
          screenName,
          pathname,
          sentTo,
          persisted,
          emailed,
        },
        p_ip_hash: fp.ipHash,
      });
    } catch (auditErr: unknown) {
      console.error("[chorus] write_audit chorus.dev_request_sent error:", auditErr);
    }
  }

  await recordChorusTurn({
    staff,
    conversationId: input.conversationId,
    surface: "backstage",
    screenPath: pathname,
    screenName,
    title: `Dev Request: ${title}`,
    messages: [
      {
        role: "dev_request",
        kind: "dev_request_sent",
        content: rawRequest,
        metadata: { title, priority, category, sentTo, inquiryId },
      },
      {
        role: "assistant",
        kind: "dev_request_sent",
        content: markdownPlan,
        metadata: { title, priority, category, sentTo, emailed, persisted, inquiryId },
      },
    ],
  });

  if (!persisted && emailError) {
    return {
      success: false,
      error: `Could not send or save dev request: ${emailError}${persistError ? ` (${persistError})` : ""}`,
    };
  }

  if (!persisted && persistError && !emailed) {
    return {
      success: false,
      error: `Could not save dev request: ${persistError}`,
    };
  }

  return {
    success: true,
    sentTo,
    persisted,
    emailed,
  };
}
