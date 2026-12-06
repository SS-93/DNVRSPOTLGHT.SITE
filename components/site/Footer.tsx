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
    <footer className="mt-auto border-t border-line bg-[#050505] px-6 py-10 text-center">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4">
        <span className="font-heading text-base text-ink">{org.name}</span>
        <nav className="flex flex-wrap justify-center gap-x-4 gap-y-2" aria-label="Footer navigation">
          {FOOTER_LINKS.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="text-xs uppercase tracking-wider text-ink-faint transition-colors hover:text-primary"
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <a
          href={`mailto:${org.publicEmail}`}
          className="text-xs text-ink-faint transition-colors hover:text-primary"
        >
          {org.publicEmail}
        </a>
        <div className="flex gap-4">
          {org.socials.map((s) => (
            <a
              key={s.label}
              href={s.href}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-ink-faint transition-colors hover:text-primary"
            >
              {s.label}
            </a>
          ))}
        </div>
        <p className="text-xs text-ink-faint">
          © 2026 {org.name}. <span className="text-primary">Powered by Buckets.</span>
        </p>
      </div>
    </footer>
  );
}
