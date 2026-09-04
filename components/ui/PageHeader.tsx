import { cn } from "@/lib/utils";
import Eyebrow from "@/components/ui/Eyebrow";

/** Shared header block for every interior page — eyebrow, display title,
 *  optional intro paragraph. Keeps heading scale/spacing consistent instead
 *  of each page re-deriving it. */
export default function PageHeader({
  eyebrow,
  title,
  description,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  className?: string;
}) {
  return (
    <div className={cn("mb-10 text-center", className)}>
      {eyebrow && <Eyebrow className="mb-3 justify-center">{eyebrow}</Eyebrow>}
      <h1 className="font-impact text-display-sm uppercase text-ink">{title}</h1>
      {description && (
        <p className="mx-auto mt-3 max-w-2xl text-body-lg text-ink-muted">{description}</p>
      )}
    </div>
  );
}
