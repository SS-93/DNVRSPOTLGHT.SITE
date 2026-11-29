import type { Metadata } from "next";
import Link from "next/link";
import {
  WfBox,
  WfNote,
  WfPageTitle,
  WfSection,
} from "@/components/wireframe";
import { org } from "@/config/organization";

export const metadata: Metadata = { title: "W15 Privacy Policy" };

export default function W15Privacy() {
  return (
    <>
      <WfSection narrow>
        <WfPageTitle
          eyebrow="Data &amp; Security"
          title="Privacy Policy"
          description="How Denver Spotlight collects, encrypts, and handles personal information across nominations, community voting, and public inquiry forms."
        />

        <div className="flex flex-col gap-6 text-body text-zinc-300">
          <WfBox label="01 · Information We Collect">
            <h4 className="font-heading text-title text-zinc-100">Verification &amp; Submissions Only</h4>
            <p className="mt-2">
              We collect only the minimum data required to operate fair community awards and respond to inquiries:
            </p>
            <ul className="mt-2 list-disc pl-5 space-y-1 text-caption text-zinc-300">
              <li>
                <strong>Voters:</strong> Email address and mobile phone number, used exclusively for sending 6-digit
                verification passcodes during balloting.
              </li>
              <li>
                <strong>Candidates:</strong> Artist name, legal contact name, email, phone, location (city/neighborhood),
                bio, and work sample links/images.
              </li>
              <li>
                <strong>Inquiries:</strong> Information voluntarily submitted via contact or sponsorship forms.
              </li>
            </ul>
          </WfBox>

          <WfBox label="02 · IP Addresses &amp; Telemetry">
            <h4 className="font-heading text-title text-zinc-100">Zero Raw IP Storage</h4>
            <p className="mt-2">
              Per locked decision L9: We do not store raw IP addresses. Inbound IP addresses are passed through a
              one-way HMAC hash combined with a rotating daily salt for bot rate-limiting and cluster detection.
              Raw IP addresses are dropped immediately after request evaluation.
            </p>
          </WfBox>

          <WfBox label="03 · No Ad Trackers or Data Brokers">
            <h4 className="font-heading text-title text-zinc-100">Your Data Is Never Sold</h4>
            <p className="mt-2">
              Denver Spotlight does not run third-party advertising trackers, pixel beacons, or data brokers.
              We use Cloudflare Turnstile for privacy-preserving bot detection (which collects no personal profiling data).
            </p>
          </WfBox>

          <WfBox label="04 · Encryption &amp; Storage">
            <h4 className="font-heading text-title text-zinc-100">Enterprise Security Architecture</h4>
            <p className="mt-2">
              Data is stored in isolated PostgreSQL tables governed by Row Level Security (RLS). Status tokens
              and session cookies are encrypted using AES-256-GCM. Media uploads are housed in private cloud storage
              buckets with strict access controls.
            </p>
          </WfBox>

          <WfBox label="05 · Data Rights &amp; Erasure">
            <h4 className="font-heading text-title text-zinc-100">Control Your Information</h4>
            <p className="mt-2">
              Candidates may edit their submitted portfolio or withdraw their nomination at any time during the
              open review window via their private status link or by contacting{" "}
              <span className="font-mono text-zinc-200">{org.publicEmail}</span>.
            </p>
          </WfBox>

          <div className="pt-4 flex justify-between items-center text-caption font-mono text-zinc-500">
            <span>Effective date: Nov 15, 2026</span>
            <Link href="/wf/legal/voting-rules" className="text-zinc-300 underline">
              View Voting Rules &rarr;
            </Link>
          </div>
        </div>

        <div className="mt-8">
          <WfNote kind="security">
            Complies with security mandates S1–S7: Tenant isolation, HMAC-hashed participant tokens, AES-256 session
            tokens, zero raw secret exposure, and strict turnstile verification.
          </WfNote>
        </div>
      </WfSection>
    </>
  );
}
