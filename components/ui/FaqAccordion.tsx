import type { FaqItem } from "@/config/content";

/** Native <details>/<summary> accordion — no JS needed for basic expand,
 *  keyboard/AT accessible for free. */
export default function FaqAccordion({ items }: { items: FaqItem[] }) {
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map((item) => (
        <details key={item.q} className="group py-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-heading text-title text-ink marker:content-none">
            <span>{item.q}</span>
            <span className="shrink-0 text-primary transition group-open:rotate-45">+</span>
          </summary>
          <p className="mt-2 text-body text-ink-muted">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
