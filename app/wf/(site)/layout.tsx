import Link from "next/link";
import SiteMenu from "@/components/site/SiteMenu";
import { WfNote, WfSlot } from "@/components/wireframe";
import { org } from "@/config/organization";
import { wfNav } from "../_nav";

/**
 * Public wireframe chrome: the real unified SiteMenu (grayscale variant) fed
 * the wireframe nav, plus a wireframe of the site footer.
 */
export default function WfSiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteMenu
        items={wfNav}
        variant="wireframe"
        homeHref="/wf/home"
        footerNote="Wireframe nav · links every /wf route"
      />
      <main id="main" className="flex-1">
        {children}
      </main>
      <footer className="border-t border-zinc-800 bg-zinc-950 px-6 py-10 md:px-10">
        <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-[1.2fr_1fr_1fr]">
          <div className="flex flex-col gap-3">
            <span className="font-heading text-base text-zinc-100">{org.name}</span>
            <WfSlot k="footer.blurb" type="text">
              <p className="text-caption text-zinc-400">{org.description}</p>
            </WfSlot>
            <a href={`mailto:${org.publicEmail}`} className="text-caption text-zinc-400 underline">
              {org.publicEmail}
            </a>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-2 text-caption text-zinc-400">
            {[
              ["Awards", "/wf/awards"],
              ["Nominate", "/wf/awards/nominate"],
              ["Vote", "/wf/awards/vote"],
              ["Results", "/wf/awards/results"],
              ["Sponsors", "/wf/get-involved/sponsors"],
              ["About", "/wf/about"],
              ["Contact", "/wf/contact"],
              ["FAQ", "/wf/faq"],
              ["Voting rules", "/wf/legal/voting-rules"],
              ["Privacy", "/wf/legal/privacy"],
            ].map(([l, h]) => (
              <Link key={h} href={h} className="hover:text-white">
                {l}
              </Link>
            ))}
          </nav>
          <div className="flex flex-col gap-3">
            <WfNote kind="data">
              Socials from <code>org.socials</code>; legal links fixed. Newsletter signup reuses{" "}
              <code>SubscribeForm</code> → <code>/api/subscribe</code>.
            </WfNote>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-600">
              © 2026 {org.name}
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
