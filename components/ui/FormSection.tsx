import Section from "@/components/ui/Section";
import Eyebrow from "@/components/ui/Eyebrow";

/** The "eyebrow + form" block repeated at the bottom of every page that
 *  collects an inquiry (RSVP, apply for funds, get involved, track pages). */
export default function FormSection({
  id,
  eyebrow,
  children,
}: {
  id?: string;
  eyebrow: string;
  children: React.ReactNode;
}) {
  return (
    <Section id={id} size="narrow" className="pt-0">
      <Eyebrow className="mb-4 justify-center">{eyebrow}</Eyebrow>
      {children}
    </Section>
  );
}
