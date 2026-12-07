import "server-only";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { env } from "@/lib/server/env";

let genAI: GoogleGenerativeAI | null = null;

function getClient(): GoogleGenerativeAI | null {
  if (!env.geminiApiKey) return null;
  genAI ??= new GoogleGenerativeAI(env.geminiApiKey);
  return genAI;
}

/**
 * Editorial correction: Fix grammar, punctuation, sentence flow while keeping the author voice.
 */
export async function improveEditorialText(
  text: string,
  context?: string
): Promise<{ success: boolean; improvedText?: string; error?: string }> {
  const client = getClient();
  if (!client) {
    return { success: false, error: "Gemini API key is not configured." };
  }

  try {
    const model = client.getGenerativeModel({ model: env.geminiModel });
    const prompt = `You are "Chorus", the editorial AI assistant for Denver Spotlight, an organization celebrating Denver creators and artists.
Your job is to polish, fix grammar, punctuation, and improve sentence flow of the text below while strictly preserving the author facts, names, and creative tone.
Do not add conversational fluff or intro/outro text. Return ONLY the polished text.

Context: ${context || "General editorial review"}
Original Text:
"""
${text}
"""`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const output = response.text()?.trim();
    return { success: true, improvedText: output || text };
  } catch (err: unknown) {
    console.error("[gemini] improveEditorialText error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to generate improvements.",
    };
  }
}

/**
 * Chorus Onboarding Assistant: Answers questions or explains Backstage screens.
 */
export async function explainBackstageScreen(
  screenName: string,
  userQuery?: string
): Promise<{ success: boolean; answer?: string; error?: string }> {
  const client = getClient();
  if (!client) {
    return { success: false, error: "Gemini API key is not configured." };
  }

  try {
    const model = client.getGenerativeModel({ model: env.geminiModel });
    const prompt = `You are "Chorus", the AI operational guide and concierge inside the Backstage portal for Denver Spotlight.
The user is viewing the "${screenName}" screen.
Provide a clear, concise, friendly 2-3 sentence guide on what this screen is for, what actions can be taken, or answer their specific question.

User Question: ${userQuery || "What can I do on this screen?"}
`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    return { success: true, answer: response.text()?.trim() };
  } catch (err: unknown) {
    console.error("[gemini] explainBackstageScreen error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to generate explanation.",
    };
  }
}

/**
 * Interactive Chorus chat with clean text formatting guidelines.
 */
export async function chatWithChorus(
  message: string,
  history: Array<{ role: "user" | "model"; text: string }>,
  screenName: string
): Promise<{ success: boolean; answer?: string; error?: string }> {
  const client = getClient();
  if (!client) {
    return { success: false, error: "Gemini API key is not configured." };
  }

  try {
    const model = client.getGenerativeModel({ model: env.geminiModel });

    const systemInstruction = `You are "Chorus", the dedicated operational assistant for Denver Spotlight Backstage.
The staff member is currently on the screen: "${screenName}".

CRITICAL FORMATTING RULES:
1. Avoid excessive markdown bolding or double asterisks (**). Do not pepper paragraphs with bold words.
2. Use clean, natural paragraph breaks and double spacing between thoughts.
3. Keep answers clear, direct, and concise (2-4 well-formed paragraphs maximum).
4. If providing steps, use clean bullet points (- or 1.) without unnecessary bolding.
5. Sound like an intelligent, capable human colleague assisting with Denver Spotlight awards, categories, nominees, media, and zines.`;

    const chatHistory = history.map((h) => ({
      role: h.role,
      parts: [{ text: h.text }],
    }));

    const chat = model.startChat({
      history: [
        {
          role: "user",
          parts: [{ text: systemInstruction }],
        },
        {
          role: "model",
          parts: [
            {
              text: "Understood. I am Chorus, your Backstage operational guide. I will provide clean, well-spaced, direct answers without cluttering the text with excessive bold formatting.",
            },
          ],
        },
        ...chatHistory,
      ],
    });

    const result = await chat.sendMessage(message);
    const response = await result.response;
    return { success: true, answer: response.text()?.trim() };
  } catch (err: unknown) {
    console.error("[gemini] chatWithChorus error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to get response from Chorus.",
    };
  }
}

export type DevRequestCategory = "bug" | "content" | "feature";

export interface DevRequestPlanInput {
  requestText: string;
  screenName: string;
  pathname: string;
  requesterName: string;
  requesterEmail: string | null;
  requesterRole: string;
  category?: DevRequestCategory;
  conversationSummary?: string;
}

export interface DevRequestPlanResult {
  success: boolean;
  title?: string;
  priority?: string;
  markdownPlan?: string;
  error?: string;
}

const CATEGORY_LABELS: Record<DevRequestCategory, string> = {
  bug: "Bug Fix",
  content: "Copy / Content",
  feature: "Feature / Update",
};

const DENVER_SPOTLIGHT_SITE_MAP = `- \`/\` — Homepage (\`app/page.tsx\`, \`components/home/AwardsHero.tsx\`, \`components/awards/PathChooser.tsx\`, \`components/home/NextShowCard.tsx\`)
- \`/events/awards\` — Denver Spotlight Awards landing & grouped categories (\`app/events/awards/page.tsx\`)
- \`/awards/nominate\` — Public nomination wizard (\`app/awards/nominate/NominateForm.tsx\`, \`lib/actions/nominations.ts\`)
- \`/awards/suggest\` — Public award category suggestions (\`app/awards/suggest/page.tsx\`, \`lib/actions/categories.ts\`)
- \`/awards/hall-of-fame\` — Hall of Fame page (\`app/awards/hall-of-fame/page.tsx\`)
- \`/vote\` — Public voting & ballots (\`app/vote/*\`)
- \`/gallery\` — Public photo/video gallery & albums (\`app/gallery/page.tsx\`, \`app/gallery/GalleryClient.tsx\`, \`lib/actions/media.ts\`)
- \`/zine\` — Cultural Zine issues & flip viewer (\`app/zine/*\`, \`lib/actions/zine.ts\`)
- \`/get-involved/performers\` — Performer Interest Form (\`app/get-involved/[slug]/page.tsx\`, \`components/forms/PerformerInterestForm.tsx\`)
- \`/contact\` — Contact & social links (\`app/contact/page.tsx\`)
- \`/backstage/*\` — Staff Backstage portal (\`app/backstage/(staff)/*\`, \`components/backstage/ChorusAssistant.tsx\`)
- Global navigation, social links & editorial copy — \`config/organization.ts\`, \`config/content.ts\`, \`components/site/SiteMenu.tsx\`, \`components/site/Footer.tsx\``;

const ROUTE_MATCHERS: Array<{ pattern: RegExp; entry: string }> = [
  {
    pattern: /\b(home|landing|hero|homepage|front page|cursor)\b/i,
    entry: "`/` (`app/page.tsx`, `components/home/AwardsHero.tsx`, `config/content.ts`)",
  },
  {
    pattern: /\b(awards page|events\/awards|official categories|season)\b/i,
    entry: "`/events/awards` (`app/events/awards/page.tsx`)",
  },
  {
    pattern: /\b(nominat|nominee|finalist|wizard)\b/i,
    entry: "`/awards/nominate` (`app/awards/nominate/NominateForm.tsx`, `lib/actions/nominations.ts`)",
  },
  {
    pattern: /\b(suggest|category|categories|tag|reorder)\b/i,
    entry: "`/awards/suggest` & `/backstage/categories` (`app/awards/suggest/page.tsx`, `lib/actions/categories.ts`)",
  },
  {
    pattern: /\b(hall of fame|inductee)\b/i,
    entry: "`/awards/hall-of-fame` (`app/awards/hall-of-fame/page.tsx`, `/backstage/hall-of-fame`)",
  },
  {
    pattern: /\b(vote|voting|ballot|tally)\b/i,
    entry: "`/vote` (`app/vote/*`)",
  },
  {
    pattern: /\b(gallery|photo|album|media|location|photographer)\b/i,
    entry: "`/gallery` & `/backstage/media` (`app/gallery/page.tsx`, `app/gallery/GalleryClient.tsx`, `lib/actions/media.ts`)",
  },
  {
    pattern: /\b(zine|issue|pdf|spread|flip)\b/i,
    entry: "`/zine` & `/backstage/zine` (`app/zine/*`, `lib/actions/zine.ts`)",
  },
  {
    pattern: /\b(performer|get involved|showcase|epk|stage name)\b/i,
    entry: "`/get-involved/performers` (`app/get-involved/[slug]/page.tsx`, `components/forms/PerformerInterestForm.tsx`)",
  },
  {
    pattern: /\b(contact|faq|inquiry|inquiries|email)\b/i,
    entry: "`/contact` (`app/contact/page.tsx`)",
  },
  {
    pattern: /\b(nav|menu|hamburger|footer|social|linkedin|instagram|link|copy|text|verbiage)\b/i,
    entry: "`config/organization.ts`, `config/content.ts` (site navigation, socials & editorial copy)",
  },
  {
    pattern: /\b(backstage|chorus|staff|team|login|role|audit)\b/i,
    entry: "`/backstage/*` (`app/backstage/(staff)/*`, `components/backstage/ChorusAssistant.tsx`)",
  },
];

function inferFallbackTitle(requestText: string, category: DevRequestCategory): string {
  const firstLine = requestText
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-*•\d.)\s]+/, "").trim())
    .find((line) => line.length > 0);
  const candidate = (firstLine || "Site Update Request").split(/[.!?](?:\s|$)/)[0]?.trim() || "Site Update Request";
  const cleaned = candidate.replace(/\s+/g, " ");
  if (cleaned.length <= 72) return cleaned;
  const cut = cleaned.slice(0, 69);
  const lastSpace = cut.lastIndexOf(" ");
  return `${lastSpace > 24 ? cut.slice(0, lastSpace) : cut}...` || `${CATEGORY_LABELS[category]} Request`;
}

function inferPriority(requestText: string, category: DevRequestCategory): string {
  const urgent = /\b(urgent|asap|broken|crash|down|cannot|can't|stuck|error|failing|blocker|not working)\b/i.test(
    requestText
  );
  if (category === "bug") return urgent ? "P1 — High (Bug)" : "P2 — Medium (Bug)";
  if (urgent) return "P1 — High";
  if (category === "content") return "P2 — Normal (Content)";
  return "P2 — Normal (Feature)";
}

function buildFallbackDevRequestPlan(input: DevRequestPlanInput): {
  title: string;
  priority: string;
  markdownPlan: string;
} {
  const category: DevRequestCategory = input.category ?? "feature";
  const categoryLabel = CATEGORY_LABELS[category];
  const title = inferFallbackTitle(input.requestText, category);
  const priority = inferPriority(input.requestText, category);
  const rawTrimmed = input.requestText.trim();

  // Split request into structured numbered points
  const segments = rawTrimmed
    .split(/\r?\n+|(?<=[.!?])\s+(?=[A-Z0-9])/)
    .map((s) => s.replace(/^[-*•\d.)\s]+/, "").trim())
    .filter((s) => s.length > 0);
  const requirements =
    segments.length > 0
      ? segments.slice(0, 8)
      : [rawTrimmed];

  const matchedRoutes: string[] = [];
  const searchSpace = `${rawTrimmed}\n${input.screenName}\n${input.pathname}\n${input.conversationSummary || ""}`;
  for (const matcher of ROUTE_MATCHERS) {
    if (matcher.pattern.test(searchSpace) && !matchedRoutes.includes(matcher.entry)) {
      matchedRoutes.push(matcher.entry);
    }
  }
  if (input.pathname && !matchedRoutes.some((r) => r.includes(input.pathname))) {
    matchedRoutes.push(`\`${input.pathname}\` (screen where staff initiated this request: ${input.screenName})`);
  }
  if (matchedRoutes.length === 0) {
    matchedRoutes.push("`/backstage/*` or public routes in `app/` and `config/content.ts` (verify target route before editing)");
  }

  const requesterDisplay = `${input.requesterName} (${input.requesterRole}${input.requesterEmail ? ` · ${input.requesterEmail}` : ""})`;

  const conversationBlock = input.conversationSummary?.trim()
    ? `\n\n### Chorus Thread Context\n${input.conversationSummary.trim()}`
    : "";

  const agentPrompt = [
    `Implement the following Denver Spotlight (${categoryLabel}) update while preserving the Cosmic Editorial Noir aesthetic (pitch black #000000 canvas, purple-only accents #a855f7 / #d50ae7, zero orange/yellow):`,
    ``,
    `Title: ${title}`,
    `Requested by: ${requesterDisplay} from ${input.screenName} (${input.pathname})`,
    `Request: "${rawTrimmed}"`,
    ``,
    `Start by inspecting: ${matchedRoutes.slice(0, 4).join("; ")}.`,
    `Verify changes with \`npx tsc --noEmit\` and \`npx eslint\` on all modified files before finishing.`,
  ].join("\n");

  const markdownPlan = `# Dev Update Request: ${title}

- **Priority:** ${priority}
- **Category:** ${categoryLabel}
- **Requested By:** ${requesterDisplay}
- **Screen / Route:** ${input.screenName} (\`${input.pathname}\`)

## Original Team Request
> ${rawTrimmed.replace(/\r?\n/g, "\n> ")}${conversationBlock}

## Structured Requirements
${requirements.map((item, idx) => `${idx + 1}. ${item}`).join("\n")}

## Likely Affected Routes & Files
${matchedRoutes.map((r) => `- ${r}`).join("\n")}

## Acceptance Criteria
- [ ] Requested ${categoryLabel.toLowerCase()} is implemented accurately and matches staff expectations.
- [ ] Visual updates follow Denver Spotlight Cosmic Editorial Noir (purple-only accents, no orange/yellow).
- [ ] No regressions on related public pages or Backstage workflows.
- [ ] \`npx tsc --noEmit\` and \`npx eslint\` pass with zero errors on touched files.

## Ready-to-Paste Agent Prompt
\`\`\`text
${agentPrompt}
\`\`\``;

  return { title, priority, markdownPlan };
}

function stripOuterCodeFence(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```(?:markdown|md)?\s*\n([\s\S]*?)\n```$/i);
  return match ? match[1].trim() : trimmed;
}

/**
 * Formats a plain-English team site update / bug report into an agent-ready
 * markdown update plan. Automatically falls back to a clean deterministic plan
 * if GEMINI_API_KEY is absent or the API errors.
 */
export async function formatDevRequestPlan(
  input: DevRequestPlanInput
): Promise<DevRequestPlanResult> {
  const cleanedRequest = input.requestText?.trim();
  if (!cleanedRequest) {
    return { success: false, error: "Please describe the site update or issue first." };
  }

  const normalizedInput: DevRequestPlanInput = {
    ...input,
    requestText: cleanedRequest,
    category: input.category ?? "feature",
  };

  const fallback = buildFallbackDevRequestPlan(normalizedInput);
  const client = getClient();
  if (!client) {
    return {
      success: true,
      title: fallback.title,
      priority: fallback.priority,
      markdownPlan: fallback.markdownPlan,
    };
  }

  try {
    const model = client.getGenerativeModel({ model: env.geminiModel });
    const categoryLabel = CATEGORY_LABELS[normalizedInput.category ?? "feature"];
    const requesterDisplay = `${normalizedInput.requesterName} (${normalizedInput.requesterRole}${
      normalizedInput.requesterEmail ? ` · ${normalizedInput.requesterEmail}` : ""
    })`;

    const prompt = `You are "Chorus", the technical coordinator AI inside Denver Spotlight Backstage.
Convert the staff member's plain-English request into a crisp, copy-pasteable, agent-ready site update plan in Markdown for a Next.js 16 + Supabase developer / AI coding agent.

SITE MAP (use ONLY accurate routes & files from this map when identifying affected areas):
${DENVER_SPOTLIGHT_SITE_MAP}

DESIGN ETHOS NOTE:
Denver Spotlight uses Cosmic Editorial Noir (pitch black #000000 canvas, purple-only accents #a855f7 / #d50ae7, zero orange or yellow).

REQUEST METADATA:
- Category: ${categoryLabel}
- Suggested Priority: ${fallback.priority}
- Requested By: ${requesterDisplay}
- Current Backstage Screen: ${normalizedInput.screenName}
- Current Route: ${normalizedInput.pathname}
${
  normalizedInput.conversationSummary?.trim()
    ? `- Recent Chorus Conversation Context:\n${normalizedInput.conversationSummary.trim()}\n`
    : ""
}
ORIGINAL TEAM REQUEST (MUST be preserved verbatim under "## Original Team Request"):
"""
${cleanedRequest}
"""

OUTPUT FORMAT REQUIREMENTS:
Return ONLY valid Markdown (no outer code fences around the entire document) using these EXACT top-level headings in order:
# Dev Update Request: <Concise Title>
- **Priority:** <priority>
- **Category:** ${categoryLabel}
- **Requested By:** ${requesterDisplay}
- **Screen / Route:** ${normalizedInput.screenName} (\`${normalizedInput.pathname}\`)

## Original Team Request
(quote the exact verbatim request)

## Structured Requirements
(numbered list 1., 2., 3. — crisp, concrete engineering requirements)

## Likely Affected Routes & Files
(bullet list mapped accurately from the site map above)

## Acceptance Criteria
(markdown checklist using - [ ])

## Ready-to-Paste Agent Prompt
(a fenced \`\`\`text code block containing a concise, self-contained prompt the developer can paste straight into an AI coding agent)`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const rawOutput = stripOuterCodeFence(response.text() || "");

    const hasRequiredSections =
      rawOutput.includes("# Dev Update Request:") &&
      rawOutput.includes("## Original Team Request") &&
      rawOutput.includes("## Structured Requirements") &&
      rawOutput.includes("## Acceptance Criteria") &&
      rawOutput.includes("## Ready-to-Paste Agent Prompt");

    if (!hasRequiredSections) {
      return {
        success: true,
        title: fallback.title,
        priority: fallback.priority,
        markdownPlan: fallback.markdownPlan,
      };
    }

    const titleMatch = rawOutput.match(/^#\s+Dev Update Request:\s*(.+)$/m);
    const priorityMatch = rawOutput.match(/^-\s+\*\*Priority:\*\*\s*(.+)$/m);

    return {
      success: true,
      title: titleMatch?.[1]?.trim() || fallback.title,
      priority: priorityMatch?.[1]?.trim() || fallback.priority,
      markdownPlan: rawOutput,
    };
  } catch (err: unknown) {
    console.error("[gemini] formatDevRequestPlan error (using deterministic fallback):", err);
    return {
      success: true,
      title: fallback.title,
      priority: fallback.priority,
      markdownPlan: fallback.markdownPlan,
    };
  }
}

export interface AudienceChorusQueryInput {
  question: string;
  totals: {
    uniqueUsers: number;
    multiChannelUsers: number;
    totalActions: number;
    totalSignupsAndNotify: number;
    totalVotes: number;
    totalNominations: number;
  };
  breakdown: Array<{
    segment: string;
    label: string;
    uniqueUsers: number;
    totalEvents: number;
    sharePct: number;
  }>;
  topUsers: Array<{
    displayName: string;
    email: string;
    organization: string | null;
    totalActions: number;
    segments: string[];
    recentHighlights: string[];
  }>;
}

function buildDeterministicAudienceAnswer(input: AudienceChorusQueryInput): string {
  const { totals, breakdown, topUsers } = input;
  const activeSegments = [...breakdown]
    .filter((b) => b.uniqueUsers > 0)
    .sort((a, b) => b.uniqueUsers - a.uniqueUsers);

  const top3 = activeSegments
    .slice(0, 3)
    .map((b) => `${b.label} (${b.uniqueUsers} users, ${b.totalEvents} events)`)
    .join("; ");

  const powerUsers = topUsers
    .slice(0, 5)
    .map(
      (u) =>
        `- ${u.displayName} (${u.email}) — ${u.totalActions} actions across ${u.segments.join(", ")}`,
    )
    .join("\n");

  return [
    `Denver Spotlight Audience Snapshot: ${totals.uniqueUsers} unique community emails recorded across ${totals.totalActions} total interactions (${totals.multiChannelUsers} multi-channel participants active in 2+ areas).`,
    top3
      ? `Top active channels: ${top3}.`
      : "No recorded community activity yet — once votes, nominations, signups, or inquiries arrive they will populate here automatically.",
    `Waitlist & launch notifications: ${totals.totalSignupsAndNotify} users on Hall of Fame Notify or Email Signups. Total nominations: ${totals.totalNominations}; total votes cast: ${totals.totalVotes}.`,
    powerUsers ? `Most engaged records:\n${powerUsers}` : "",
    "Tip: Use the segment pills above to filter any cohort and click Export CSV for immediate Mailchimp, Resend, or spreadsheet outreach.",
  ]
    .filter(Boolean)
    .join("\n\n");
}

/**
 * Chorus AI Audience Analyst: Answers natural-language staff questions about
 * Backstage users, usage behavior across voting/nominating/categories/sponsors/contact,
 * and suggests targeted community outreach actions.
 */
export async function analyzeAudienceWithChorus(
  input: AudienceChorusQueryInput,
): Promise<{ success: boolean; answer: string }> {
  const fallback = buildDeterministicAudienceAnswer(input);
  const client = getClient();
  if (!client) {
    return { success: true, answer: fallback };
  }

  try {
    const model = client.getGenerativeModel({ model: env.geminiModel });
    const prompt = `You are "Chorus", the audience intelligence analyst inside Denver Spotlight Backstage CRM.
Answer the staff member's question using ONLY the live database metrics and user summary below. Do not invent numbers or contacts.

STYLE RULES:
- Clear, actionable, human tone.
- Avoid excessive markdown asterisks (**). Use crisp paragraphs and clean bullet points (- ).
- Highlight concrete numbers, cross-channel behavior insights (e.g. people who nominated AND subscribed, sponsor leads, Hall of Fame notify waitlist), and practical next steps.

LIVE AUDIENCE TOTALS:
${JSON.stringify(input.totals, null, 2)}

USAGE BEHAVIOR BREAKDOWN BY SEGMENT:
${JSON.stringify(input.breakdown, null, 2)}

TOP / RECENT MATCHING USERS (up to 40):
${JSON.stringify(input.topUsers.slice(0, 40), null, 2)}

STAFF QUESTION:
${input.question}`;

    const result = await model.generateContent(prompt);
    const text = result.response.text()?.trim();
    return { success: true, answer: text || fallback };
  } catch (err) {
    console.error("[gemini] analyzeAudienceWithChorus error:", err);
    return { success: true, answer: fallback };
  }
}
