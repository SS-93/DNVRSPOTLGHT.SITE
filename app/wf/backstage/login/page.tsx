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

export default async function B1Login({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const isSent = one(sp.sent) === "true";

  return (
    <>
      <WfSection narrow className="py-16">
        <div className="text-center">
          <WfPageTitle
            eyebrow="Staff Authentication"
            title="Denver Spotlight Backstage"
            description="Restricted access for awards committee, production leads, and system administrators."
          />
        </div>

        {!isSent ? (
          <div className="mx-auto max-w-md flex flex-col gap-6">
            <WfBox label="Invite-Only Staff Sign In">
              <p className="text-body text-zinc-300">
                Enter your staff email address to receive a secure, passwordless magic sign-in link.
              </p>

              <div className="mt-6">
                <WfField
                  label="Authorized Staff Email"
                  name="email"
                  type="email"
                  placeholder="editor@denverspotlight.org"
                  hint="Must be listed in backstage_staff table."
                  required
                />
              </div>

              <div className="mt-6">
                <WfButton href="/wf/backstage/login?sent=true" className="w-full justify-center">
                  Send Magic Sign-In Link &rarr;
                </WfButton>
              </div>
            </WfBox>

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
              Per locked decision L4 &amp; L10: Passwordless magic links powered by Supabase Auth with server-side
              role verification against <code>backstage_staff</code>. Unauthorized addresses receive a generic notice.
            </WfNote>
          </div>
        ) : (
          <div className="mx-auto max-w-md flex flex-col gap-6">
            <WfBox label="Magic Link Dispatched" className="text-center py-8">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-zinc-400 bg-zinc-900 text-xl text-zinc-100">
                ✉
              </div>
              <h3 className="mt-4 font-heading text-title text-zinc-100">Check Your Email</h3>
              <p className="mx-auto mt-2 text-body text-zinc-400">
                A secure login link has been dispatched to your authorized inbox. The link expires in 15 minutes.
              </p>
              <div className="mt-6 flex justify-center gap-3">
                <WfButton href="/wf/backstage/login" variant="secondary" size="sm">
                  Use another address
                </WfButton>
                <WfButton href="/wf/backstage?role=owner" size="sm">
                  Simulate Auth Callback (B2) &rarr;
                </WfButton>
              </div>
            </WfBox>
          </div>
        )}
      </WfSection>
    </>
  );
}
