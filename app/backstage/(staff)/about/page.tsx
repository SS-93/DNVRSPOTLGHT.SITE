import type { Metadata } from "next";
import { requireStaff } from "@/lib/server/auth";
import { getAboutCmsData } from "@/lib/actions/about-cms";
import AboutCmsManager from "./AboutCmsManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About, Team & FAQ · Denver Spotlight Backstage",
};

export default async function BackstageAboutPage() {
  await requireStaff("content");
  const data = await getAboutCmsData();

  return (
    <AboutCmsManager
      initialAbout={data.about}
      initialTeam={data.teamMembers}
      initialFaqs={data.faqItems}
    />
  );
}
