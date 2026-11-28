import type { Metadata } from "next";
import Link from "next/link";
import {
  WfBox,
  WfButton,
  WfField,
  WfNote,
  WfPageTitle,
  WfSection,
  WfTabs,
} from "@/components/wireframe";
import { season } from "../../_data";
import { SAMPLE } from "../../_nav";
import { one, type SearchParams } from "../../_util";

export const metadata: Metadata = { title: "W6 Lobby · Recover My Link" };

export default async function W6Lobby({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const isSent = one(sp.sent) === "true";

  return (
    <>
      <div className="border-b border-zinc-800 px-6 py-3 md:px-10">
        <WfTabs
          label="Preview state"
          items={[
            { label: "Request form", href: "/wf/lobby", active: !isSent },
            { label: "Dispatched confirmation", href: "/wf/lobby?sent=true", active: isSent },
          ]}
        />
      </div>

      <WfSection narrow>
        <WfPageTitle
          eyebrow="Participant Lobby"
          title="Check My Nomination"
          description={`Lost your private status link? We'll email a fresh one for your ${season.name} nomination.`}
        />

        {!isSent ? (
          <div className="flex flex-col gap-6">
            <WfBox label="Find My Nomination">
              <p className="text-body text-zinc-300">
                Enter the email address you used when submitting your nomination. If an active nomination is
                on file, we will immediately send a secure, single-use status link to your inbox.
              </p>

              <div className="mt-6">
                <WfField
                  label="Verified Email Address"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="artist@example.com"
                  hint="We will dispatch the private token link to this address."
                  required
                />
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <WfButton href="/wf/lobby?sent=true">Send Status Link &rarr;</WfButton>
                <Link
                  href="/wf/awards/nominate"
                  className="font-mono text-xs uppercase tracking-wider text-zinc-400 hover:text-white"
                >
                  Haven&rsquo;t nominated yet? Enter here &rarr;
                </Link>
              </div>
            </WfBox>

            <div className="rounded-card border border-zinc-800 bg-zinc-950 p-4">
              <span className="font-mono text-[10px] uppercase text-zinc-500">Reviewer Shortcut</span>
              <p className="mt-1 text-caption text-zinc-400">
                Jump directly to a sample candidate status view:
              </p>
              <div className="mt-3">
                <WfButton href={`/wf/lobby/status/${SAMPLE.token}`} variant="secondary" size="sm">
                  View Sample Candidate Status (W5) &rarr;
                </WfButton>
              </div>
            </div>

            <WfNote kind="security">
              Per locked decision L7 &amp; security guidelines: The endpoint protects against email enumeration.
              It always returns a generic success response regardless of whether the email exists.
              Rate limited via <code>LIMITS.lobbyResendPerTarget</code> and Turnstile protected
              (<code>resendStatusLink</code>, Phase 2.M).
            </WfNote>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            <WfBox label="Link Dispatched" className="text-center py-8">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-zinc-400 bg-zinc-900 text-xl text-zinc-100">
                ✉
              </div>
              <h3 className="mt-4 font-heading text-title text-zinc-100">Check Your Inbox</h3>
              <p className="mx-auto mt-2 max-w-md text-body text-zinc-400">
                If an active nomination matches the email provided, a private status link has been sent.
                Click the link in your email to open your candidate dashboard.
              </p>

              <div className="mt-6 flex justify-center gap-3">
                <WfButton href="/wf/lobby" variant="secondary" size="sm">
                  Try another address
                </WfButton>
                <WfButton href={`/wf/lobby/status/${SAMPLE.token}`} size="sm">
                  Preview Sample Status Page &rarr;
                </WfButton>
              </div>
            </WfBox>
          </div>
        )}
      </WfSection>
    </>
  );
}
