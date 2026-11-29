import type { Metadata } from "next";
import {
  WfBox,
  WfButton,
  WfField,
  WfNote,
  WfPageTitle,
  WfSection,
} from "@/components/wireframe";
import { one, type SearchParams } from "../../_util";

export const metadata: Metadata = { title: "B1 Backstage Login" };

/**
 * B1 — Backstage sign-in. Email + password (Supabase Auth), with a
 * "Forgot password" flow that emails a 6-digit code. The working version
 * lives at /backstage/login and /backstage/reset.
 */
export default async function B1Login({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const reset = one(sp.reset); // undefined | "email" | "code"

  return (
    <>
      <WfSection narrow className="py-16">
        <div className="text-center">
          <WfPageTitle
            eyebrow="Staff Authentication"
            title="Denver Spotlight Backstage"
            description="Restricted access for the awards committee, editors, and owners."
          />
        </div>

        <div className="mx-auto max-w-md flex flex-col gap-6">
          {!reset && (
            <WfBox label="Staff Sign In">
              <div className="flex flex-col gap-4">
                <WfField label="Email" name="email" type="email" placeholder="you@denverspotlight.org" required />
                <WfField label="Password" name="password" type="password" placeholder="••••••••••" required />
              </div>
              <div className="mt-6 flex items-center justify-between gap-3">
                <WfButton href="/wf/backstage?role=owner">Sign in &rarr;</WfButton>
                <WfButton href="/wf/backstage/login?reset=email" variant="secondary" size="sm">
                  Forgot password?
                </WfButton>
              </div>
            </WfBox>
          )}

          {reset === "email" && (
            <WfBox label="Reset Password · Step 1">
              <p className="text-body text-zinc-300">Enter your Backstage email. We&apos;ll send a 6-digit code.</p>
              <div className="mt-6">
                <WfField label="Email" name="email" type="email" placeholder="you@denverspotlight.org" required />
              </div>
              <div className="mt-6 flex items-center justify-between gap-3">
                <WfButton href="/wf/backstage/login?reset=code">Send code &rarr;</WfButton>
                <WfButton href="/wf/backstage/login" variant="secondary" size="sm">Back to sign in</WfButton>
              </div>
            </WfBox>
          )}

          {reset === "code" && (
            <WfBox label="Reset Password · Step 2">
              <p className="text-body text-zinc-300">
                If that email has a Backstage account, we sent it a code. It expires in 10 minutes.
              </p>
              <div className="mt-6 flex flex-col gap-4">
                <WfField label="6-digit code" name="code" placeholder="123456" required />
                <WfField label="New password" name="password" type="password" hint="At least 10 characters, letters and a number." required />
                <WfField label="Confirm new password" name="confirm" type="password" required />
              </div>
              <div className="mt-6 flex items-center justify-between gap-3">
                <WfButton href="/wf/backstage/login">Update password &rarr;</WfButton>
                <WfButton href="/wf/backstage/login?reset=email" variant="secondary" size="sm">Send a new code</WfButton>
              </div>
            </WfBox>
          )}

          {/* REVIEWER ROLE SHORTCUTS */}
          <div className="rounded-card border border-zinc-800 bg-zinc-900/50 p-4">
            <span className="font-mono text-[10px] uppercase text-zinc-500">
              Wireframe Reviewer Fast-Login
            </span>
            <p className="mt-1 text-caption text-zinc-400">
              Preview Backstage as different staff roles:
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <WfButton href="/wf/backstage?role=owner" size="sm" variant="secondary">
                Login as Owner
              </WfButton>
              <WfButton href="/wf/backstage?role=committee" size="sm" variant="secondary">
                Login as Committee
              </WfButton>
              <WfButton href="/wf/backstage?role=editor" size="sm" variant="secondary">
                Login as Editor
              </WfButton>
              <WfButton href="/wf/backstage?role=media" size="sm" variant="secondary">
                Login as Media
              </WfButton>
            </div>
          </div>

          <WfNote kind="security">
            Email + password via Supabase Auth; accounts are invite-only (an owner sends an invite link, the
            invitee sets a password). Wrong email or password shows one generic message. Password reset uses a
            6-digit emailed code (10-minute expiry, 5 attempts). Roles are checked server-side on every page.
          </WfNote>
        </div>
      </WfSection>
    </>
  );
}
