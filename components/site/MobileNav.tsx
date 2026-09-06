"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { org, type NavItem } from "@/config/organization";
import { cn } from "@/lib/utils";

/**
 * Hamburger button + full-screen animated menu — mimics reactbits.dev's
 * "Navigation 6" block (staggered stacked-link reveal, escape-to-close,
 * scroll lock) rebuilt with this site's own nav data, dark palette, and
 * fonts instead of the block's demo content, light theme, and image
 * hover-previews (which need per-link art we don't have).
 */
export default function MobileNav() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-nav"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((v) => !v)}
        className="relative z-[60] flex h-9 w-9 flex-col items-center justify-center gap-1.5"
      >
        <span className={cn("h-px w-5 bg-ink transition", open && "translate-y-[3.5px] rotate-45")} />
        <span className={cn("h-px w-5 bg-ink transition", open && "opacity-0")} />
        <span className={cn("h-px w-5 bg-ink transition", open && "-translate-y-[3.5px] -rotate-45")} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-50 flex h-[100dvh] flex-col justify-between bg-black/98 px-8 pt-24 pb-10"
            role="dialog"
            aria-modal="true"
            aria-label="Main menu"
          >
            <nav id="mobile-nav" aria-label="Main">
              <ul className="flex flex-col">
                {org.nav.map((item, index) => (
                  <MobileNavItem key={item.href} item={item} index={index} onNavigate={() => setOpen(false)} />
                ))}
              </ul>
            </nav>

            <motion.footer
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, delay: 0.3 }}
              className="flex items-center justify-between gap-4 border-t border-line pt-6"
            >
              <p className="text-caption text-ink-faint">
                © {new Date().getFullYear()} {org.name}
              </p>
              <ul className="flex gap-4">
                {org.socials.map((social) => (
                  <li key={social.href}>
                    <a
                      href={social.href}
                      target="_blank"
                      rel="noreferrer"
                      className="text-caption uppercase tracking-wider text-ink-muted transition-colors hover:text-primary"
                    >
                      {social.label}
                    </a>
                  </li>
                ))}
              </ul>
            </motion.footer>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MobileNavItem({
  item,
  index,
  onNavigate,
}: {
  item: NavItem;
  index: number;
  onNavigate: () => void;
}) {
  return (
    <motion.li
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.35, delay: 0.1 + index * 0.05, ease: [0.25, 0.1, 0.25, 1] }}
      className="border-b border-line/60 py-3 last:border-0"
    >
      <Link
        href={item.href}
        onClick={onNavigate}
        className="block font-impact text-4xl uppercase leading-none text-ink transition-colors hover:text-primary"
      >
        {item.label}
      </Link>
      {item.children && (
        <ul className="mt-3 flex flex-col gap-2">
          {item.children.map((child) => (
            <li key={child.href}>
              <Link
                href={child.href}
                onClick={onNavigate}
                className="block font-mono text-xs uppercase tracking-wider text-ink-muted transition-colors hover:text-primary font-medium"
              >
                {child.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </motion.li>
  );
}
