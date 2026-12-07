"use server";

import { assertStaff } from "@/lib/server/auth";
import { loadAudienceDirectory, SEGMENT_LABELS, type AudienceSegment } from "@/lib/server/audience";
import { analyzeAudienceWithChorus } from "@/lib/server/gemini";
import { recordChorusTurn } from "@/lib/server/chorus-archive";
import { env } from "@/lib/server/env";

export interface AudienceChorusResponse {
  answer?: string;
  error?: string;
  conversationId?: string | null;
}

export async function queryAudienceWithChorusAction(input: {
  question: string;
  segmentFilter?: string;
  conversationId?: string | null;
}): Promise<AudienceChorusResponse> {
  const staff = await assertStaff("overview");
  const question = String(input.question ?? "").trim();
  if (!question) {
    return { error: "Enter a question for Chorus to analyze." };
  }

  const directory = await loadAudienceDirectory(staff.orgId);

  const segmentFilter = input.segmentFilter ?? "all";
  let scopedUsers = directory.users;
  if (segmentFilter === "signups_all") {
    scopedUsers = scopedUsers.filter(
      (u) => u.segments.includes("signups") || u.segments.includes("hof_notify"),
    );
  } else if (segmentFilter !== "all") {
    scopedUsers = scopedUsers.filter((u) =>
      u.segments.includes(segmentFilter as AudienceSegment),
    );
  }

  // Sort by engagement (most actions first) so Chorus sees top power users + leads
  const rankedUsers = [...scopedUsers]
    .sort((a, b) => b.totalActions - a.totalActions || b.lastSeenAt.localeCompare(a.lastSeenAt))
    .slice(0, 40)
    .map((u) => ({
      displayName: u.displayName,
      email: u.email,
      organization: u.organization,
      totalActions: u.totalActions,
      segments: u.segments.map((s) => SEGMENT_LABELS[s]),
      recentHighlights: u.recentHighlights,
    }));

  const res = await analyzeAudienceWithChorus({
    question,
    totals: directory.totals,
    breakdown: directory.breakdown,
    topUsers: rankedUsers,
  });

  const savedConvId = await recordChorusTurn({
    staff,
    conversationId: input.conversationId ?? null,
    surface: "backstage_audience",
    screenPath: "/backstage/users",
    screenName: "Users & Audience Intelligence",
    title: `Audience Query: ${question.slice(0, 64)}`,
    messages: [
      {
        role: "user",
        kind: "chat",
        content: question,
        metadata: { segmentFilter, totalUsers: directory.totals.uniqueUsers },
      },
      {
        role: "assistant",
        kind: "chat",
        content: res.answer,
        model: env.geminiModel,
      },
    ],
  });

  return {
    answer: res.answer,
    conversationId: savedConvId,
  };
}
