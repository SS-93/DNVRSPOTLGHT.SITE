import type { Metadata } from "next";
import {
  WfBox,
  WfButton,
  WfField,
  WfImage,
  WfPageTitle,
  WfSection,
} from "@/components/wireframe";

export const metadata: Metadata = { title: "W14 Denver Artist Fund" };

export default function W14ArtistFund() {
  return (
    <>
      <WfSection>
        <WfPageTitle
          eyebrow="Mutual Aid &amp; Grants"
          title="The Denver Artist Fund"
          description="Direct micro-grants, rehearsal space stipends, and emergency relief for independent creators living and working across Denver Metro."
        />

        <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr] items-start">
          <div className="flex flex-col gap-6">
            <WfBox label="Why The Fund Exists">
              <p className="text-body text-zinc-200">
                Independent creative work is inherently vulnerable: stolen gear, sudden rent hikes, unexpected health
                events, or lack of rehearsal space can silence artists before their work ever finds an audience.
              </p>
              <p className="mt-3 text-body text-zinc-300">
                The Denver Artist Fund was established as a no-bureaucracy micro-grant mechanism funded by corporate
                gala proceeds, community donors, and ticket revenue. 100% of donor dollars go straight to active artists.
              </p>
            </WfBox>

            <WfBox label="Grant Programs">
              <div className="space-y-4">
                <div className="border border-zinc-800 rounded p-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-heading text-title text-zinc-100">Gear &amp; Studio Micro-Grants</h4>
                    <span className="font-mono text-sm text-zinc-300">$500 – $1,500</span>
                  </div>
                  <p className="mt-1 text-caption text-zinc-400">
                    Rapid funding for stolen instruments, broken studio hardware, master recording fees, or exhibition materials.
                  </p>
                </div>

                <div className="border border-zinc-800 rounded p-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-heading text-title text-zinc-100">Rehearsal Space Subsidies</h4>
                    <span className="font-mono text-sm text-zinc-300">$250 / mo</span>
                  </div>
                  <p className="mt-1 text-caption text-zinc-400">
                    Direct credits applied to partner rehearsal rooms, ceramic studios, and printmaking facilities in Denver.
                  </p>
                </div>
              </div>
            </WfBox>

            {/* APPLICATION / INQUIRY */}
            <WfBox label="Apply for Fund Support">
              <p className="text-body text-zinc-300">
                Applications are reviewed on a rolling monthly basis by the Denver Spotlight Community Advisory Board.
              </p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <WfField label="Full Name" name="name" placeholder="Artist name" required />
                <WfField label="Email" name="email" type="email" placeholder="you@example.com" required />
                <WfField label="Creative Discipline" name="discipline" placeholder="e.g. Musician, Muralist" />
                <WfField label="Requested Amount" name="amount" placeholder="e.g. $750" />
              </div>
              <div className="mt-4">
                <WfField
                  as="textarea"
                  label="Project Need or Emergency Description"
                  name="need"
                  placeholder="Tell us what you are creating or what immediate emergency assistance you require."
                  required
                />
              </div>
              <div className="mt-6">
                <WfButton href="/wf/artist-fund?applied=true">
                  Submit Application &rarr;
                </WfButton>
              </div>
            </WfBox>
          </div>

          <div className="flex flex-col gap-6">
            <WfImage label="Grant Recipient in Studio · RiNo Art District" ratio="4/3" />

            <WfBox label="Fund Allocation Model">
              <div className="space-y-3 font-mono text-caption text-zinc-400">
                <div className="flex justify-between border-b border-zinc-800 pb-2">
                  <span>Direct artist grants:</span>
                  <span className="text-zinc-100 font-bold">65%</span>
                </div>
                <div className="flex justify-between border-b border-zinc-800 pb-2">
                  <span>Rehearsal space credits:</span>
                  <span className="text-zinc-100 font-bold">20%</span>
                </div>
                <div className="flex justify-between border-b border-zinc-800 pb-2">
                  <span>Emergency relief pool:</span>
                  <span className="text-zinc-100 font-bold">15%</span>
                </div>
                <div className="flex justify-between pt-1">
                  <span>Admin / overhead fees:</span>
                  <span className="text-zinc-100 font-bold">0% (Underwritten)</span>
                </div>
              </div>
            </WfBox>

            <WfBox label="Support The Fund">
              <p className="text-caption text-zinc-300">
                Tax-deductible contributions and corporate matches directly empower Denver creatives.
              </p>
              <div className="mt-4">
                <WfButton href="/wf/contact?track=artist-fund" variant="secondary" size="sm" className="w-full justify-center">
                  Make a Donor Pledge &rarr;
                </WfButton>
              </div>
            </WfBox>
          </div>
        </div>
      </WfSection>
    </>
  );
}
