/**
 * "Step N: Title" flanked by two hairlines that blend from the page's black
 * background into color at their outer edges — cobalt blue on the left,
 * silver on the right, both warming into brand purple toward the label in
 * the middle. No orange/amber in the mix, consistent with the rest of the
 * site's brand-purple-only rule.
 */
export default function StepStatusBar({
  step,
  total,
  title,
}: {
  step: number;
  total: number;
  title: string;
}) {
  return (
    <div className="flex items-center gap-2.5 sm:gap-4" role="status" aria-live="polite">
      <span
        aria-hidden="true"
        className="h-px min-w-4 flex-1 bg-gradient-to-r from-transparent via-[#2563eb]/50 to-[#a855f7]/80"
      />
      <span className="min-w-0 text-center font-mono text-[10px] uppercase leading-snug tracking-[0.14em] text-ink-muted sm:shrink-0 sm:whitespace-nowrap sm:text-[11px] sm:tracking-[0.25em]">
        Step {step} <span className="text-ink-faint">/</span> {total}
        <span className="mx-1.5 text-ink-faint sm:mx-2">·</span>
        <span className="text-white">{title}</span>
      </span>
      <span
        aria-hidden="true"
        className="h-px min-w-4 flex-1 bg-gradient-to-l from-transparent via-[#94a3b8]/50 to-[#a855f7]/80"
      />
    </div>
  );
}
