import { cn } from "@/lib/utils";

const RATIOS = {
  "1/1": "aspect-square",
  "4/3": "aspect-[4/3]",
  "3/4": "aspect-[3/4]",
  "16/9": "aspect-video",
  "9/16": "aspect-[9/16]",
  "3/1": "aspect-[3/1]",
  "21/9": "aspect-[21/9]",
} as const;

/** Classic crossed-box image placeholder. `label` says what goes there. */
export default function WfImage({
  label = "Image",
  ratio = "16/9",
  className,
  rounded = true,
}: {
  label?: string;
  ratio?: keyof typeof RATIOS;
  className?: string;
  rounded?: boolean;
}) {
  return (
    <div
      role="img"
      aria-label={`Image placeholder: ${label}`}
      className={cn(
        "relative w-full overflow-hidden border border-zinc-700 bg-zinc-900",
        rounded && "rounded-card",
        RATIOS[ratio],
        className,
      )}
    >
      <svg
        className="absolute inset-0 h-full w-full text-zinc-700"
        preserveAspectRatio="none"
        viewBox="0 0 100 100"
        aria-hidden="true"
      >
        <line x1="0" y1="0" x2="100" y2="100" stroke="currentColor" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
        <line x1="100" y1="0" x2="0" y2="100" stroke="currentColor" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="absolute inset-x-2 bottom-2 truncate text-center font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
        <span className="bg-zinc-900 px-1.5">{label}</span>
      </span>
    </div>
  );
}
