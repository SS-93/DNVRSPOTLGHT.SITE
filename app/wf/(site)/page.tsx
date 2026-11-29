import type { Metadata } from "next";
import Link from "next/link";
import { WfNote, WfSection, WfPageTitle } from "@/components/wireframe";
import { wfRoutes, wfNav, type WfRoute } from "../_nav";

export const metadata: Metadata = { title: "Site map" };

function RouteList({ routes }: { routes: WfRoute[] }) {
  return (
    <ul className="divide-y divide-zinc-800 border-y border-zinc-800">
      {routes.map((r) => (
        <li key={r.href}>
          <Link
            href={r.href}
            className="grid gap-1 py-3 hover:bg-zinc-950 sm:grid-cols-[4rem_14rem_1fr_auto] sm:items-baseline sm:gap-4"
          >
            <span className="font-mono text-xs font-bold text-zinc-100">{r.id}</span>
            <span className="font-heading text-title text-zinc-100">{r.name}</span>
            <span className="text-caption text-zinc-400">{r.purpose}</span>
            <span className="font-mono text-[10px] text-zinc-500">{r.final}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function WfIndex() {
  const extras = wfNav.find((n) => n.label === "Extras")?.children ?? [];
  return (
    <>
      <WfSection>
        <WfPageTitle
          eyebrow="Denver Spotlight · Awards Season"
          title="Wireframes"
          description="Clickable, grayscale, real fonts. Approve structure and flow here before styling or wiring (AGENTS.awards L2). Every page lists its behaviour, motion moments, data sources and states as notes."
        />
        <div className="grid gap-3 md:grid-cols-3">
          <WfNote kind="behaviour" title="How to review">
            Open the <b>Menu</b> (same component as the real site) or use this list. Pages with states have a{" "}
            <b>Preview state</b> switcher at the top.
          </WfNote>
          <WfNote kind="cms" title="Dashed boxes">
            A dashed box tagged <code>CMS: page.section.key</code> is text/media the team edits in Backstage (B7).
          </WfNote>
          <WfNote kind="security">
            <code>noindex, nofollow</code>. These routes never get real data, forms never submit.
          </WfNote>
        </div>
      </WfSection>

      <WfSection title="Public · W1–W15">
        <RouteList routes={wfRoutes.filter((r) => r.area === "public")} />
      </WfSection>

      <WfSection title="Backstage · B1–B10">
        <RouteList routes={wfRoutes.filter((r) => r.area === "backstage")} />
      </WfSection>

      <WfSection id="extras" title="Extras (parked pages)">
        <p className="mb-4 max-w-2xl text-body text-zinc-400">
          The menu&rsquo;s Extras tab parks every page that isn&rsquo;t sorted into the main IA yet. Same idea on
          the real site (<code className="font-mono">org.nav</code> → /extras).
        </p>
        <ul className="flex flex-wrap gap-2">
          {extras.map((e) => (
            <li key={e.label}>
              <Link
                href={e.href}
                className="inline-block rounded-pill border border-zinc-700 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-300 hover:border-zinc-300"
              >
                {e.label}
              </Link>
            </li>
          ))}
        </ul>
      </WfSection>
    </>
  );
}
