import Link from "next/link";
import { org } from "@/config/organization";

const FOOTER_LINKS = [
  { label: "About", href: "/about" },
  { label: "Events", href: "/events" },
  { label: "Get Involved", href: "/get-involved" },
  { label: "Contact", href: "/contact" },
  { label: "Extras", href: "/extras" },
  { label: "Gallery", href: "/gallery" },
] as const;

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-line bg-[#050505] px-4 pt-10 pb-[max(2.5rem,env(safe-area-inset-bottom))] text-center sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4">
        <span className="font-heading text-base text-ink">{org.name}</span>
        <nav className="flex flex-wrap justify-center gap-x-3 gap-y-1 sm:gap-x-4" aria-label="Footer navigation">
          {FOOTER_LINKS.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="inline-block px-1.5 py-1.5 text-xs uppercase tracking-wider text-ink-faint transition-colors hover:text-primary"
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <a
          href={`mailto:${org.publicEmail}`}
          className="inline-block break-all py-1 text-xs text-ink-faint transition-colors hover:text-primary"
        >
          {org.publicEmail}
        </a>
        <div className="flex flex-wrap justify-center gap-3 sm:gap-4">
          {org.socials.map((s) => (
            <a
              key={s.label}
              href={s.href}
              target="_blank"
              rel="noreferrer"
              className="inline-block px-1.5 py-1.5 text-xs text-ink-faint transition-colors hover:text-primary"
            >
              {s.label}
            </a>
          ))}
        </div>
        <div className="flex flex-col items-center gap-2.5 pt-1">
          <p className="text-xs text-ink-faint">© 2026 {org.name}.</p>
          <Link
            href="/buckets"
            className="group inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.14em] text-white/30 transition-colors duration-300 hover:text-white/70"
            title="Powered by buckets.media"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="h-3 w-3 text-neutral-300/45 transition-all duration-300 group-hover:scale-110 group-hover:text-white/80"
            >
              <path d="M13 2 4.5 13.5h6L9.5 22 19.5 10.5h-6L13 2z" />
            </svg>
            <span>Powered by buckets.media</span>
          </Link>
        </div>
      </div>
    </footer>
  );
}
