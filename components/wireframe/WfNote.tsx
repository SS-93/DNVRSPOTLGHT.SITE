import { cn } from "@/lib/utils";

export type WfNoteKind =
  | "behaviour"
  | "motion"
  | "data"
  | "state"
  | "a11y"
  | "security"
  | "cms"
  | "copy";

const TAG: Record<WfNoteKind, string> = {
  behaviour: "Behaviour",
  motion: "Motion",
  data: "Data",
  state: "State",
  a11y: "A11y",
  security: "Security",
  cms: "CMS",
  copy: "Copy",
};

/**
 * Annotation callout ("sticky note"). Inverted (light on dark) so it never
 * reads as part of the design. `kind` tags what the note is about:
 * behaviour, motion moment, data source (loader/action), state, a11y, etc.
 */
export default function WfNote({
  kind = "behaviour",
  title,
  children,
  className,
}: {
  kind?: WfNoteKind;
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <aside
      className={cn(
        "rounded-lg border-l-4 border-zinc-500 bg-zinc-200 px-3.5 py-2.5 text-[13px] leading-snug text-zinc-900",
        className,
      )}
      aria-label={`Wireframe note: ${TAG[kind]}`}
    >
      <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-600">
        ✎ {TAG[kind]}
        {title ? <span className="text-zinc-900"> · {title}</span> : null}
      </p>
      <div className="mt-1 [&_code]:rounded [&_code]:bg-zinc-300 [&_code]:px-1 [&_code]:font-mono [&_code]:text-[12px] [&_li]:ml-4 [&_li]:list-disc">
        {children}
      </div>
    </aside>
  );
}
