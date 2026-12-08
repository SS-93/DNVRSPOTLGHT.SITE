import SilkWaves from "@/components/ui/silk-waves";
import type { Metadata } from "next";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import Section from "@/components/ui/Section";
import PageHeader from "@/components/ui/PageHeader";
import InquiryForm from "@/components/forms/InquiryForm";
import { org } from "@/config/organization";
import { contactInquiryTypes } from "@/config/content";
import { getPageCopy } from "@/lib/actions/page-copy";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact",
  description: `Get in touch with ${org.name}.`,
};

const interestOptions = contactInquiryTypes.map((t) => ({ label: t.label, value: t.form }));

export default async function ContactPage() {
  const pageCopy = await getPageCopy("contact");
  return (
    <>
      <SiteMenu />
      <main className="relative flex-1 overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10 h-full w-full">
          <SilkWaves opacity={0.45} speed={0.7} scale={3} />
        </div>
        <Section size="narrow">
          <PageHeader
            eyebrow={pageCopy.eyebrow}
            title={pageCopy.title}
            description={pageCopy.description}
          />
          <InquiryForm sourcePage="/contact" interestOptions={interestOptions} />

          <div className="mt-8 flex flex-col items-center gap-2 text-center">
            <a href={`mailto:${org.publicEmail}`} className="text-body text-ink-muted hover:text-primary">
              {org.publicEmail}
            </a>
            <div className="flex gap-4">
              {org.socials.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noreferrer"
                  className="text-caption uppercase tracking-wider text-ink-faint hover:text-primary"
                >
                  {s.label}
                </a>
              ))}
            </div>
          </div>
        </Section>
      </main>
      <Footer />
    </>
  );
}
