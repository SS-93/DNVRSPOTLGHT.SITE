import type { Metadata } from "next";
import { requireStaff, BACKSTAGE_ACCESS, type BackstageArea } from "@/lib/server/auth";
import { signOutAction } from "@/lib/actions/staff-auth";
import { org } from "@/config/organization";
import ChorusAssistant from "@/components/backstage/ChorusAssistant";
import BackstageNav, { type BackstageNavItem } from "@/components/backstage/BackstageNav";

export const metadata: Metadata = {
  title: "Backstage",
  robots: { index: false, follow: false },
};

const NAV: (BackstageNavItem & { area: BackstageArea })[] = [
  { href: "/backstage", label: "Dashboard", area: "overview", group: "Overview" },
  { href: "/backstage/reports", label: "Excel Reports", area: "overview", group: "Overview" },
  { href: "/backstage/users", label: "Users & Exports", area: "overview", group: "Overview" },
  { href: "/backstage/categories", label: "Categories", area: "season", group: "Awards & Submissions" },
  { href: "/backstage/nominations", label: "Submissions", area: "nominations", group: "Awards & Submissions" },
  { href: "/backstage/hall-of-fame", label: "Hall of Fame", area: "season", group: "Awards & Submissions" },
  { href: "/backstage/pages", label: "Page Titles & Copy", area: "content", group: "Content & Media" },
  { href: "/backstage/media", label: "Media Library", area: "media", group: "Content & Media" },
  { href: "/backstage/zine", label: "Zine", area: "content", group: "Content & Media" },
  { href: "/backstage/playlists", label: "Playlists & Banner", area: "content", group: "Content & Media" },
  { href: "/backstage/donate", label: "Donate", area: "content", group: "Content & Media" },
  { href: "/backstage/sponsors", label: "Sponsors", area: "content", group: "Content & Media" },
  { href: "/backstage/about", label: "About & FAQ", area: "content", group: "Content & Media" },
  { href: "/backstage/team", label: "Team", area: "team", group: "Organization" },
];

/** Signed-in Backstage shell. requireStaff() is the real gate (proxy is optimistic). */
export default async function BackstageStaffLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff("overview");
  const nav: BackstageNavItem[] = NAV.filter((n) =>
    (BACKSTAGE_ACCESS[n.area] as readonly string[]).includes(staff.role),
  ).map(({ href, label, group }) => ({ href, label, group }));

  return (
    <div data-backstage="true" className="relative z-10 min-h-screen bg-black text-neutral-200">
      <BackstageNav
        orgName={org.name}
        items={nav}
        staffLabel={staff.displayName ?? staff.email ?? "Staff"}
        staffRole={staff.role}
        signOutAction={signOutAction}
      />
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
      <ChorusAssistant />
    </div>
  );
}
