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
    <div className="flex items-center gap-4" role="status" aria-live="polite">
      <span
        aria-hidden="true"
        className="h-px flex-1 bg-gradient-to-r from-transparent via-[#2563eb]/50 to-[#a855f7]/80"
      />
      <span className="shrink-0 whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.25em] text-ink-muted">
        Step {step} <span className="text-ink-faint">/</span> {total}
        <span className="mx-2 text-ink-faint">·</span>
        <span className="text-white">{title}</span>
      </span>
      <span
        aria-hidden="true"
        className="h-px flex-1 bg-gradient-to-l from-transparent via-[#94a3b8]/50 to-[#a855f7]/80"
      />
    </div>
  );
}
