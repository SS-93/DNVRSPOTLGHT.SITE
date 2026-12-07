"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Menu,
  X,
} from "lucide-react";

export interface BackstageNavItem {
  href: string;
  label: string;
  group: "Overview" | "Awards & Submissions" | "Content & Media" | "Organization";
}

export default function BackstageNav({
  orgName,
  items,
  staffLabel,
  staffRole,
  signOutAction,
}: {
  orgName: string;
  items: BackstageNavItem[];
  staffLabel: string;
  staffRole: string;
  signOutAction: () => Promise<void>;
}) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const railRef = useRef<HTMLDivElement>(null);

  const isActive = (href: string) => {
    if (href === "/backstage") return pathname === "/backstage";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const activeItem = items.find((i) => isActive(i.href)) ?? items[0];

  // Auto-center active pill in horizontal scroll rail
  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const activeEl = rail.querySelector<HTMLElement>('[data-active="true"]');
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [pathname]);

  // Escape closes drawer
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  const scrollRail = (dx: number) => {
    railRef.current?.scrollBy({ left: dx, behavior: "smooth" });
  };

  const groups: BackstageNavItem["group"][] = [
    "Overview",
    "Awards & Submissions",
    "Content & Media",
    "Organization",
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-neutral-800 bg-neutral-950/95 backdrop-blur-md">
        {/* Top Compact Utility Row */}
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open Backstage CRM menu"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-purple-500/40 bg-purple-950/35 px-2.5 py-1.5 font-mono text-xs font-semibold text-[#d8b4fe] transition hover:border-[#D50AE7] hover:bg-purple-900/50 hover:text-white"
            >
              <Menu className="h-4 w-4" />
              <span className="hidden sm:inline">Menu</span>
            </button>

            <Link
              href="/backstage"
              className="truncate font-mono text-xs uppercase tracking-[0.18em] text-neutral-300 hover:text-white"
            >
              {orgName} · Backstage
            </Link>

            {activeItem ? (
              <span className="hidden rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#d8b4fe] md:inline-flex">
                {activeItem.label}
              </span>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-2 text-xs sm:gap-3">
            <Link
              href="/backstage/account"
              className="hidden max-w-[180px] truncate text-neutral-300 hover:text-white md:inline"
              title="Account settings & change password"
            >
              {staffLabel} ·{" "}
              <span className="uppercase tracking-wide text-neutral-500">{staffRole}</span>
            </Link>
            <Link
              href="/backstage/account"
              className="rounded-md border border-neutral-700 px-2.5 py-1 text-xs text-neutral-300 hover:bg-neutral-800 hover:text-white"
            >
              Account
            </Link>
            <form action={signOutAction}>
              <button
                type="submit"
                className="cursor-pointer rounded-md border border-neutral-700 px-2.5 py-1 text-xs text-neutral-300 hover:bg-neutral-800 hover:text-white"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>

        {/* Horizontal Scroll-Wheel Pill Status Bar */}
        <div className="border-t border-neutral-900 bg-black/75">
          <div className="mx-auto flex max-w-6xl items-center gap-1 px-2 py-2 sm:px-4">
            <button
              type="button"
              onClick={() => scrollRail(-220)}
              aria-label="Scroll sections left"
              className="hidden h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-neutral-800 bg-neutral-950 text-neutral-400 transition hover:border-purple-500/60 hover:text-white sm:inline-flex"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>

            <div
              ref={railRef}
              onWheel={(e) => {
                if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && railRef.current) {
                  railRef.current.scrollLeft += e.deltaY;
                }
              }}
              className="flex flex-1 items-center gap-1.5 overflow-x-auto px-1 py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {items.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    data-active={active ? "true" : "false"}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-wider transition ${
                      active
                        ? "border border-[#D50AE7] bg-[#D50AE7]/20 font-semibold text-white shadow-[0_0_14px_rgba(213,10,231,0.3)]"
                        : "border border-neutral-800/90 bg-neutral-950 text-neutral-400 hover:border-purple-500/50 hover:text-white"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => scrollRail(220)}
              aria-label="Scroll sections right"
              className="hidden h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-neutral-800 bg-neutral-950 text-neutral-400 transition hover:border-purple-500/60 hover:text-white sm:inline-flex"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Slide-Over Hamburger Navigation Drawer */}
      {drawerOpen ? (
        <div
          className="fixed inset-0 z-50 flex bg-black/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Backstage CRM Navigation"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            className="flex h-full w-full max-w-xs flex-col justify-between overflow-y-auto border-r border-purple-500/25 bg-neutral-950 p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-neutral-800 pb-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#a855f7]">
                    {orgName}
                  </p>
                  <h2 className="text-base font-bold text-white">Backstage CRM</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close Backstage menu"
                  className="cursor-pointer rounded-full border border-neutral-800 p-1.5 text-neutral-400 hover:border-purple-500 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-5">
                {groups.map((groupName) => {
                  const groupItems = items.filter((i) => i.group === groupName);
                  if (groupItems.length === 0) return null;
                  return (
                    <div key={groupName} className="space-y-1.5">
                      <p className="px-2 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
                        {groupName}
                      </p>
                      <div className="space-y-1">
                        {groupItems.map((item) => {
                          const active = isActive(item.href);
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              onClick={() => setDrawerOpen(false)}
                              className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition ${
                                active
                                  ? "border border-purple-500/50 bg-purple-950/50 text-white"
                                  : "text-neutral-300 hover:bg-neutral-900 hover:text-white"
                              }`}
                            >
                              <span>{item.label}</span>
                              {active ? (
                                <span className="h-1.5 w-1.5 rounded-full bg-[#D50AE7]" />
                              ) : null}
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 space-y-3 border-t border-neutral-800 pt-4">
              <div className="px-2 text-xs text-neutral-400">
                <p className="truncate font-semibold text-white">{staffLabel}</p>
                <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                  Role: {staffRole}
                </p>
              </div>
              <Link
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-lg border border-neutral-800 bg-black/60 px-3 py-2 font-mono text-xs text-neutral-300 hover:border-purple-500/50 hover:text-white"
              >
                <span>Open Live Website</span>
                <ExternalLink className="h-3.5 w-3.5 text-[#a855f7]" />
              </Link>
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}
