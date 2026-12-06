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
    const model = client.getGenerativeModel({ model: "gemini-3.5-flash-lite" });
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
  } catch (err: any) {
    console.error("[gemini] improveEditorialText error:", err);
    return { success: false, error: err.message || "Failed to generate improvements." };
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
    const model = client.getGenerativeModel({ model: "gemini-3.5-flash-lite" });
    const prompt = `You are "Chorus", the AI operational guide and concierge inside the Backstage portal for Denver Spotlight.
The user is viewing the "${screenName}" screen.
Provide a clear, concise, friendly 2-3 sentence guide on what this screen is for, what actions can be taken, or answer their specific question.

User Question: ${userQuery || "What can I do on this screen?"}
`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    return { success: true, answer: response.text()?.trim() };
  } catch (err: any) {
    console.error("[gemini] explainBackstageScreen error:", err);
    return { success: false, error: err.message || "Failed to generate explanation." };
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
    const model = client.getGenerativeModel({ model: "gemini-3.5-flash-lite" });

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
  } catch (err: any) {
    console.error("[gemini] chatWithChorus error:", err);
    return { success: false, error: err.message || "Failed to get response from Chorus." };
  }
}
