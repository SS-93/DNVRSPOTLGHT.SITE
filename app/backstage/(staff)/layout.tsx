import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff, BACKSTAGE_ACCESS, type BackstageArea } from "@/lib/server/auth";
import { signOutAction } from "@/lib/actions/staff-auth";
import { org } from "@/config/organization";
import ChorusAssistant from "@/components/backstage/ChorusAssistant";

export const metadata: Metadata = {
  title: "Backstage",
  robots: { index: false, follow: false },
};

const NAV: { href: string; label: string; area: BackstageArea }[] = [
  { href: "/backstage", label: "Dashboard", area: "overview" },
  { href: "/backstage/categories", label: "Categories", area: "season" },
  { href: "/backstage/nominations", label: "Nominees", area: "nominations" },
  { href: "/backstage/media", label: "Media Library", area: "media" },
  { href: "/backstage/zine", label: "Zine", area: "content" },
  { href: "/backstage/about", label: "About & FAQ", area: "content" },
  { href: "/backstage/hall-of-fame", label: "Hall of Fame", area: "season" },
  { href: "/backstage/team", label: "Team", area: "team" },
];

/** Signed-in Backstage shell. requireStaff() is the real gate (proxy is optimistic). */
export default async function BackstageStaffLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff("overview");
  const nav = NAV.filter((n) => (BACKSTAGE_ACCESS[n.area] as readonly string[]).includes(staff.role));
  return (
    <div className="relative z-10 min-h-screen bg-black text-neutral-200">
      <header className="border-b border-neutral-800 bg-neutral-950">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/backstage" className="font-mono text-xs uppercase tracking-[0.2em] text-neutral-400">
            {org.name} · Backstage
          </Link>
          <nav className="flex gap-4 text-sm">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className="text-neutral-300 hover:text-white">
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <Link
              href="/backstage/account"
              className="text-neutral-300 hover:text-white"
              title="Account settings & change password"
            >
              {staff.displayName ?? staff.email} ·{" "}
              <span className="uppercase tracking-wide text-neutral-500">{staff.role}</span>
            </Link>
            <Link
              href="/backstage/account"
              className="rounded-md border border-neutral-700 px-2.5 py-1 text-xs text-neutral-300 hover:bg-neutral-800"
            >
              Account
            </Link>
            <form action={signOutAction}>
              <button type="submit" className="rounded-md border border-neutral-700 px-3 py-1 text-neutral-300 hover:bg-neutral-800">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
      <ChorusAssistant />
    </div>
  );
}
