import Link from "next/link";
import { cn } from "@/lib/utils";

/** Stat tile (Backstage overview, integrity). Optional link + hint. */
export function WfStat({
  label,
  value,
  hint,
  href,
  className,
}: {
  label: string;
  value: string | number;
  hint?: string;
  href?: string;
  className?: string;
}) {
  const body = (
    <>
      <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-zinc-500">{label}</p>
      <p className="mt-2 font-mono text-3xl font-light tabular-nums text-zinc-100">{value}</p>
      {hint && <p className="mt-1 text-caption text-zinc-500">{hint}</p>}
    </>
  );
  const cls = cn("block rounded-card border border-zinc-700 bg-zinc-950 p-4", href && "hover:border-zinc-400", className);
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/**
 * Numbered step indicator. Pass `hrefs` to make each step a link (so a
 * reviewer can jump around a flow). Current step gets aria-current="step".
 */
export function WfStepper({
  steps,
  current,
  hrefs,
  label = "Progress",
  className,
}: {
  steps: string[];
  current: number;
  hrefs?: string[];
  label?: string;
  className?: string;
}) {
  return (
    <nav aria-label={label} className={cn("w-full", className)}>
      <ol className="flex flex-wrap gap-x-1 gap-y-2">
        {steps.map((s, i) => {
          const state = i < current ? "done" : i === current ? "current" : "todo";
          const inner = (
            <span
              className={cn(
                "flex items-center gap-2 rounded-pill border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider",
                state === "current" && "border-zinc-100 bg-zinc-100 text-zinc-950",
                state === "done" && "border-zinc-500 text-zinc-300",
                state === "todo" && "border-dashed border-zinc-700 text-zinc-500",
              )}
            >
              <span aria-hidden="true">{state === "done" ? "✓" : i + 1}</span>
              {s}
            </span>
          );
          return (
            <li key={s} aria-current={state === "current" ? "step" : undefined}>
              {hrefs?.[i] ? (
                <Link href={hrefs[i]} className="block">
                  {inner}
                </Link>
              ) : (
                inner
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

const PHASE_LABEL: Record<string, string> = {
  draft: "Draft",
  nominations: "Nominations open",
  review: "Under review",
  voting: "Voting open",
  closed: "Voting closed",
  results: "Results published",
};

/** Season-phase pill. `active` = filled. */
export function WfPhaseBadge({
  phase,
  active = true,
  className,
}: {
  phase: string;
  active?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.18em]",
        active ? "border-zinc-100 bg-zinc-100 text-zinc-950" : "border-zinc-600 text-zinc-400",
        className,
      )}
    >
      <span aria-hidden="true">{active ? "●" : "○"}</span>
      {PHASE_LABEL[phase] ?? phase}
    </span>
  );
}

/** Small status pill for rows (Submitted, Needs info, Finalist…). */
export function WfPill({ children, strong = false }: { children: React.ReactNode; strong?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-pill border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider",
        strong ? "border-zinc-200 text-zinc-100" : "border-zinc-700 text-zinc-400",
      )}
    >
      {children}
    </span>
  );
}

/**
 * Link-based tab strip / state switcher. Used both for real tabs and for
 * "Preview state:" toggles that let reviewers flip a wireframe between states.
 */
export function WfTabs({
  items,
  label,
  className,
}: {
  items: { label: string; href: string; active?: boolean }[];
  label: string;
  className?: string;
}) {
  return (
    <nav aria-label={label} className={cn("flex flex-wrap items-center gap-2", className)}>
      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">{label}:</span>
      {items.map((t) => (
        <Link
          key={t.href + t.label}
          href={t.href}
          aria-current={t.active ? "page" : undefined}
          scroll={false}
          className={cn(
            "rounded-pill border px-3 py-1 font-mono text-[11px] uppercase tracking-wider",
            t.active ? "border-zinc-100 bg-zinc-100 text-zinc-950" : "border-zinc-700 text-zinc-300 hover:border-zinc-400",
          )}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

/** Page section wrapper using the real rhythm tokens (py-section). */
export function WfSection({
  children,
  title,
  eyebrow,
  id,
  className,
  narrow = false,
}: {
  children: React.ReactNode;
  title?: React.ReactNode;
  eyebrow?: React.ReactNode;
  id?: string;
  className?: string;
  narrow?: boolean;
}) {
  return (
    <section id={id} className={cn("border-b border-zinc-900 px-6 py-section md:px-10", className)}>
      <div className={cn("mx-auto", narrow ? "max-w-2xl" : "max-w-6xl")}>
        {eyebrow && (
          <p className="mb-2 font-mono text-eyebrow uppercase tracking-[0.3em] text-zinc-500">{eyebrow}</p>
        )}
        {title && <h2 className="mb-6 font-heading text-headline text-zinc-100">{title}</h2>}
        {children}
      </div>
    </section>
  );
}

/** Interior page header — mirrors components/ui/PageHeader proportions. */
export function WfPageTitle({
  eyebrow,
  title,
  description,
  className,
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("mb-8", className)}>
      {eyebrow && <p className="mb-3 font-mono text-eyebrow uppercase tracking-[0.3em] text-zinc-500">{eyebrow}</p>}
      <h1 className="font-impact text-display-sm uppercase text-zinc-100">{title}</h1>
      {description && <div className="mt-3 max-w-2xl text-body-lg text-zinc-400">{description}</div>}
    </header>
  );
}

/**
 * Static modal representation. Rendered when a URL state asks for it; the
 * close link drops that state. role=dialog so the semantics are reviewed too.
 */
export function WfModal({
  title,
  closeHref,
  children,
}: {
  title: string;
  closeHref: string;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/80 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="wf-modal-title"
        className="w-full max-w-lg rounded-card border border-zinc-500 bg-zinc-950 p-5 shadow-2xl"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id="wf-modal-title" className="font-heading text-title text-zinc-100">
            {title}
          </h2>
          <Link href={closeHref} scroll={false} className="font-mono text-xs uppercase text-zinc-400 hover:text-white">
            ✕ Close
          </Link>
        </div>
        {children}
      </div>
    </div>
  );
}
