"use server";

import { assertStaff } from "@/lib/server/auth";
import { improveEditorialText, explainBackstageScreen } from "@/lib/server/gemini";

export async function improveCopyAction(text: string, context?: string): Promise<{
  success: boolean;
  improvedText?: string;
  error?: string;
}> {
  await assertStaff("overview"); // Any staff role can use Chorus
  if (!text || text.trim().length === 0) {
    return { success: false, error: "No text provided to polish." };
  }
  return await improveEditorialText(text, context);
}

export async function explainScreenAction(screenName: string, query?: string): Promise<{
  success: boolean;
  answer?: string;
  error?: string;
}> {
  await assertStaff("overview");
  return await explainBackstageScreen(screenName, query);
}

export async function chatWithChorusAction(
  message: string,
  history: Array<{ role: "user" | "model"; text: string }>,
  screenName: string
): Promise<{ success: boolean; answer?: string; error?: string }> {
  await assertStaff("overview");
  if (!message || message.trim().length === 0) {
    return { success: false, error: "Empty message." };
  }
  const { chatWithChorus } = await import("@/lib/server/gemini");
  return await chatWithChorus(message, history, screenName);
}
