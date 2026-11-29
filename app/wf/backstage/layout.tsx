import type { Metadata } from "next";
import Link from "next/link";
import { org } from "@/config/organization";

export const metadata: Metadata = {
  title: {
    template: "%s · Backstage Wireframe · Denver Spotlight",
    default: "Backstage · Denver Spotlight",
  },
};

const BACKSTAGE_NAV = [
  { label: "Overview", href: "/wf/backstage", id: "B2" },
  { label: "Nominations", href: "/wf/backstage/nominations", id: "B3" },
  { label: "Season & Rules", href: "/wf/backstage/season", id: "B4" },
  { label: "Integrity", href: "/wf/backstage/integrity", id: "B5" },
  { label: "Inbox", href: "/wf/backstage/inbox", id: "B6" },
  { label: "Content", href: "/wf/backstage/content", id: "B7" },
  { label: "Media", href: "/wf/backstage/media", id: "B8" },
  { label: "Sponsors", href: "/wf/backstage/sponsors", id: "B9" },
  { label: "Team", href: "/wf/backstage/team", id: "B10" },
  { label: "Audit Log", href: "/wf/backstage/audit", id: "B10" },
];

export default function WfBackstageLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-zinc-950 text-zinc-100">
      {/* BACKSTAGE TOP CHROME */}
      <header className="border-b border-zinc-800 bg-black/90 sticky top-0 z-40 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-4">
            <Link href="/wf/backstage" className="flex items-center gap-2">
              <span className="font-heading text-title tracking-tight text-white">{org.name}</span>
              <span className="rounded bg-zinc-800 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-zinc-300">
                Backstage
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden font-mono text-[11px] text-zinc-400 sm:inline">
              Staff: <strong className="text-zinc-200">owner</strong> (full permissions)
            </span>
            <Link
              href="/wf/backstage/login"
              className="rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1 font-mono text-xs text-zinc-400 hover:border-zinc-600 hover:text-white"
            >
              Sign out
            </Link>
          </div>
        </div>

        {/* NAVIGATION STRIP */}
        <nav
          aria-label="Backstage navigation"
          className="mx-auto flex max-w-7xl overflow-x-auto px-4 sm:px-6 border-t border-zinc-900 scrollbar-none"
        >
          <ul className="flex items-center gap-1 py-1.5 font-mono text-xs whitespace-nowrap">
            {BACKSTAGE_NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="rounded px-2.5 py-1 text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100 transition-colors"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      {/* CONTENT */}
      <main className="flex-1 pb-16">{children}</main>

      {/* BACKSTAGE FOOTER */}
      <footer className="border-t border-zinc-900 bg-black px-4 py-4 text-center font-mono text-[11px] text-zinc-500">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <span>Denver Spotlight Backstage · Internal Staff Portal</span>
          <span>Role-Based Access: owner, committee, editor, media</span>
        </div>
      </footer>
    </div>
  );
}
