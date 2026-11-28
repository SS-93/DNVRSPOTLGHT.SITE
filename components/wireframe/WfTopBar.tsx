"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export interface WfTopBarRoute {
  id: string;
  name: string;
  pattern: string;
  final: string;
}

/**
 * Slim "WIREFRAME · <page> · W#" strip at the very top of every /wf page.
 * Resolves the current pathname against the registry passed from the server
 * layout (app/wf/_nav.ts), so the label can't drift from the site map.
 */
export default function WfTopBar({ routes }: { routes: WfTopBarRoute[] }) {
  const pathname = usePathname() ?? "/wf";
  const clean = pathname.replace(/\/+$/, "") || "/";
  const route = routes.find((r) =>
    new RegExp(`^${r.pattern.replace(/\[[^\]]+\]/g, "[^/]+")}$`).test(clean),
  );

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-zinc-800 bg-zinc-100 px-4 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-zinc-900 md:px-6">
      <p>
        <span className="font-bold">Wireframe</span>
        <span aria-hidden="true"> · </span>
        <span>{route?.name ?? "Unlisted page"}</span>
        <span aria-hidden="true"> · </span>
        <span className="font-bold">{route?.id ?? "?"}</span>
        {route && route.final !== "—" && (
          <span className="hidden normal-case tracking-normal text-zinc-600 sm:inline"> → final route {route.final}</span>
        )}
      </p>
      <Link href="/wf" className="underline underline-offset-2 hover:no-underline">
        Site map
      </Link>
    </div>
  );
}
