import type { Metadata } from "next";
import {
  WfBox,
  WfButton,
  WfImage,
  WfNote,
  WfPageTitle,
  WfSection,
  WfSlot,
} from "@/components/wireframe";
import { org } from "@/config/organization";

export const metadata: Metadata = { title: "W14 About" };

export default function W14About() {
  return (
    <>
      <WfSection>
        <WfPageTitle
          eyebrow="Our Story &amp; Purpose"
          title={`About ${org.name}`}
          description={org.description}
        />

        <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr] items-start">
          <div className="flex flex-col gap-6">
            <WfBox label="The Mission">
              <WfSlot k="about.mission" type="text">
                <p className="text-body text-zinc-200">
                  {org.name} was founded to solve a persistent challenge in Denver&rsquo;s creative scene:
                  extraordinary artists and cultural venues thrive underground, but systemic recognition,
                  sustainable funding, and cross-genre solidarity are hard to sustain without centralized platforms.
                </p>
                <p className="mt-3 text-body text-zinc-300">
                  Through monthly showcase gatherings (Spotlight Connects), the annual Denver Spotlight Awards,
                  and direct micro-grants via the Denver Artist Fund, we provide the infrastructure for Denver&rsquo;s
                  creative vanguard to thrive.
                </p>
              </WfSlot>
            </WfBox>

            <WfBox label="Core Pillars">
              <div className="grid gap-4 sm:grid-cols-3 text-caption">
                <div className="border border-zinc-800 rounded p-3">
                  <h4 className="font-heading text-title text-zinc-100">Recognition</h4>
                  <p className="mt-1 text-zinc-400">
                    A transparent, community-verified awards ceremony free of paywalls and corporate favoritism.
                  </p>
                </div>
                <div className="border border-zinc-800 rounded p-3">
                  <h4 className="font-heading text-title text-zinc-100">Connection</h4>
                  <p className="mt-1 text-zinc-400">
                    Monthly live showcases and open mic nights bringing together musicians, poets, and visual creators.
                  </p>
                </div>
                <div className="border border-zinc-800 rounded p-3">
                  <h4 className="font-heading text-title text-zinc-100">Mutual Aid</h4>
                  <p className="mt-1 text-zinc-400">
                    Direct emergency grants and performance stipends funded by community contributions.
                  </p>
                </div>
              </div>
            </WfBox>

            <div className="flex gap-4">
              <WfButton href="/wf/get-involved">Get Involved &rarr;</WfButton>
              <WfButton href="/wf/contact" variant="secondary">Contact the Team</WfButton>
            </div>
          </div>

          <div className="flex flex-col gap-6">
            <WfSlot k="about.team_photo" type="image">
              <WfImage label="Denver Spotlight Team &amp; Founders · 2026" ratio="4/3" />
            </WfSlot>

            <WfBox label="Organization Factsheet">
              <div className="space-y-3 font-mono text-caption text-zinc-400">
                <div className="flex justify-between border-b border-zinc-800 pb-2">
                  <span>Legal entity:</span>
                  <span className="text-zinc-200">Denver Spotlight LLC</span>
                </div>
                <div className="flex justify-between border-b border-zinc-800 pb-2">
                  <span>Founded:</span>
                  <span className="text-zinc-200">Denver, CO (2025)</span>
                </div>
                <div className="flex justify-between border-b border-zinc-800 pb-2">
                  <span>Public contact:</span>
                  <span className="text-zinc-200">{org.publicEmail}</span>
                </div>
              </div>
            </WfBox>

            <WfNote kind="cms">
              Managed in Backstage Content Editor (B7). Slots allow rich narrative updates and leadership changes.
            </WfNote>
          </div>
        </div>
      </WfSection>
    </>
  );
}
