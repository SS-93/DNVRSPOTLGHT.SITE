import type { Metadata } from "next";
import { requireStaff } from "@/lib/server/auth";
import { loadAudienceDirectory } from "@/lib/server/audience";
import UsersDirectoryClient from "./UsersDirectoryClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Users, Behavior & Exports · Denver Spotlight Backstage",
};

export default async function BackstageUsersPage() {
  const staff = await requireStaff("overview");
  const data = await loadAudienceDirectory(staff.orgId);

  return <UsersDirectoryClient data={data} />;
}
