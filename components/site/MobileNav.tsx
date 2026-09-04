"use client";

import { useState } from "react";
import Link from "next/link";
import { org, type NavItem } from "@/config/organization";
import { cn } from "@/lib/utils";

/** Slide-down mobile drawer. Header hides the desktop <nav> below `md`; this
 *  is the only way to reach any nav link on a phone, so it must ship with the
 *  nested nav model (children render as an indented sub-list). */
export default function MobileNav() {
  const [open, setOpen] = useState(false);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-nav"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-9 w-9 flex-col items-center justify-center gap-1.5"
      >
        <span className={cn("h-px w-5 bg-ink transition", open && "translate-y-[3.5px] rotate-45")} />
        <span className={cn("h-px w-5 bg-ink transition", open && "opacity-0")} />
        <span className={cn("h-px w-5 bg-ink transition", open && "-translate-y-[3.5px] -rotate-45")} />
      </button>

      {open && (
        <nav
          id="mobile-nav"
          className="absolute inset-x-0 top-full border-b border-line bg-black/95 px-6 py-4 backdrop-blur"
        >
          <ul className="flex flex-col gap-1">
            {org.nav.map((item) => (
              <MobileNavItem key={item.href} item={item} onNavigate={() => setOpen(false)} />
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}

function MobileNavItem({ item, onNavigate }: { item: NavItem; onNavigate: () => void }) {
  return (
    <li className="border-b border-line/60 py-2 last:border-0">
      <Link
        href={item.href}
        onClick={onNavigate}
        className="block py-2 font-heading text-sm uppercase tracking-wider text-ink"
      >
        {item.label}
      </Link>
      {item.children && (
        <ul className="mb-1 flex flex-col gap-1 pl-3">
          {item.children.map((child) => (
            <li key={child.href}>
              <Link
                href={child.href}
                onClick={onNavigate}
                className="block py-1.5 text-sm text-ink-muted"
              >
                {child.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
