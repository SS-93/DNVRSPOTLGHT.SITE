import { z } from "zod";
import { antiAbuseFields } from "@/lib/schemas/inquiry";

export const verifyChannel = z.enum(["email", "sms"]);
export const verifyPurpose = z.enum(["nominate", "vote", "lobby"]);

export const startVerificationSchema = z.object({
  channel: verifyChannel,
  purpose: verifyPurpose,
  /** Raw email or phone as typed; normalised server-side. */
  target: z.string().trim().min(3).max(254),
  ...antiAbuseFields,
});

export const confirmVerificationSchema = z.object({
  channel: verifyChannel,
  purpose: verifyPurpose,
  target: z.string().trim().min(3).max(254),
  code: z.string().trim().regex(/^\d{4,10}$/, "Enter the code we sent you"),
});

export type StartVerificationInput = z.input<typeof startVerificationSchema>;
export type ConfirmVerificationInput = z.input<typeof confirmVerificationSchema>;
