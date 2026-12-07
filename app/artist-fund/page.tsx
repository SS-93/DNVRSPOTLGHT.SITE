import type { Metadata } from "next";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import Section from "@/components/ui/Section";
import PageHeader from "@/components/ui/PageHeader";
import Eyebrow from "@/components/ui/Eyebrow";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import InquiryForm from "@/components/forms/InquiryForm";
import FormSection from "@/components/ui/FormSection";
import SilkWaves from "@/components/ui/silk-waves";
import { artistFund } from "@/config/content";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { normalizeDonateConfig } from "@/lib/donate-config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Artist Fund",
  description: artistFund.body,
};

export default async function ArtistFundPage() {
  const admin = getSupabaseAdmin();
  let donateLive = false;
  if (admin) {
    const { data: orgData } = await admin
      .from("organizations")
      .select("config_overrides")
      .limit(1)
      .maybeSingle();
    const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
    donateLive = normalizeDonateConfig(overrides.donate_cms).isPublished;
  }

  return (
    <>
      <SiteMenu />
      <main className="relative flex-1 overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10 h-full w-full">
          <SilkWaves opacity={0.45} speed={0.7} scale={3} />
        </div>
        <Section size="narrow">
          <PageHeader eyebrow="Support Local Artists" title="The Artist Fund" />
          <p className="text-body-lg text-ink-muted">{artistFund.body}</p>

          <div className="mt-8">
            <Card>
              <h3 className="font-heading text-title text-ink">Donate</h3>
              <p className="mt-2 text-body text-ink-muted">
                {donateLive
                  ? "Support local Denver artists directly through our live online giving portals."
                  : "Online giving is launching soon. Leave your info below and we’ll follow up when it’s live."}
              </p>
              <Button href={donateLive ? "/donate" : "#apply"} variant="ghost" size="sm" className="mt-4">
                {donateLive ? "Donate Online →" : "Notify Me"}
              </Button>
            </Card>
          </div>
        </Section>

        <FormSection id="apply" eyebrow="Stay in the Loop">
          <InquiryForm defaultInterest="artist-fund" sourcePage="/artist-fund" />
        </FormSection>

        <Section size="narrow" className="pt-0">
          <Eyebrow className="mb-4 justify-center">Fund Policies</Eyebrow>
          <Card>
            <p className="text-body text-ink-muted">{artistFund.policy}</p>
          </Card>
        </Section>
      </main>
      <Footer />
    </>
  );
}
