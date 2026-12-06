import SilkWaves from "@/components/ui/silk-waves";
import type { Metadata } from "next";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import Section from "@/components/ui/Section";
import PageHeader from "@/components/ui/PageHeader";
import Eyebrow from "@/components/ui/Eyebrow";
import InquiryForm from "@/components/forms/InquiryForm";
import FaqAccordion from "@/components/ui/FaqAccordion";
import { org } from "@/config/organization";
import { contactInquiryTypes, faq } from "@/config/content";

export const metadata: Metadata = {
  title: "Contact",
  description: `Get in touch with ${org.name}.`,
};

const interestOptions = contactInquiryTypes.map((t) => ({ label: t.label, value: t.form }));

export default function ContactPage() {
  return (
    <>
      <SiteMenu />
      <main className="relative flex-1 overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10 h-full w-full">
          <SilkWaves opacity={0.45} speed={0.7} scale={3} />
        </div>
        <Section size="narrow">
          <PageHeader
            eyebrow="Get in Touch"
            title="Contact"
            description="Have questions about Spotlight Connects? Interested in performing, vending, sponsoring, or partnering with us? We'd love to hear from you."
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

        <Section size="narrow" className="pt-0">
          <Eyebrow className="mb-4 justify-center">FAQ</Eyebrow>
          <FaqAccordion items={faq} />
        </Section>
      </main>
      <Footer />
    </>
  );
}
