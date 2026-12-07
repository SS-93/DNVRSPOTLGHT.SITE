"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { ArrowLeft, Menu, X } from "lucide-react";
import { org, visibleNav, type NavItem } from "@/config/organization";
import { DEFAULT_SITE_BANNER, type SiteBannerConfig } from "@/lib/site-banner";
import BendingMarquee from "@/components/react-bits/bending-marquee";
import StaggeredText from "@/components/react-bits/staggered-text";
import { cn } from "@/lib/utils";

/**
 * The single site menu (AGENTS.awards.md L3).
 *
 * A sticky bar (logo · optional bending marquee · Menu pill) that opens a
 * full-screen overlay. Refactored out of the reactbits "Navigation 6" block:
 * same Geist Mono + StaggeredText treatment, but the items now come from
 * `org.nav` (white-label rule) instead of hardcoded demo arrays, and nested
 * `children` render as groups inside the overlay.
 *
 * Behaviour kept from the block: Escape closes, body scroll locks while open.
 * Added: focus moves into the dialog on open, Tab is trapped inside it, focus
 * returns to the trigger on close, and reduced-motion drops every transition
 * and the per-letter stagger.
 */
export interface SiteMenuProps {
  /** Menu tree. Defaults to `org.nav`. A parent with `children` renders as a
   *  group: the parent label links to its own href, children list beneath. */
  items?: NavItem[];
  /** Show the bending marquee of top-level labels in the desktop bar. */
  marquee?: boolean;
  /** "brand" = site styling. "wireframe" = grayscale (no brand colour) for /wf. */
  variant?: "brand" | "wireframe";
  /** Where the logo links. */
  homeHref?: string;
  /** Optional small label rendered in the overlay footer (e.g. "Wireframe nav"). */
  footerNote?: string;
  /** Show upper-left Back arrow on non-home pages. Defaults to true on brand pages. */
  showBack?: boolean;
  className?: string;
}

const EASE = [0.25, 0.1, 0.25, 1] as const;

const subscribeNoop = () => () => {};

export default function SiteMenu({
  items = visibleNav(org.nav),
  marquee = true,
  variant = "brand",
  homeHref = "/",
  footerNote,
  showBack,
  className,
}: SiteMenuProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [banner, setBanner] = useState<SiteBannerConfig>(DEFAULT_SITE_BANNER);
  const mono = variant === "wireframe";

  useEffect(() => {
    if (mono || !marquee) return;
    let active = true;
    fetch("/api/site-banner", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: SiteBannerConfig | null) => {
        if (active && data && typeof data.text === "string") {
          setBanner(data);
        }
      })
      .catch(() => {
        // Keep default announcement text on offline/network error
      });
    return () => {
      active = false;
    };
  }, [mono, marquee]);
  // Hydration-safe reduced motion: the server render and the first client
  // render both assume "motion allowed" so the markup matches; the user's
  // reduced-motion preference is applied only after mount.
  const prefersReduced = useReducedMotion();
  const mounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
  const reduce = mounted && (prefersReduced ?? false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  const close = useCallback(() => setOpen(false), []);

  const isHome = pathname === "/" || pathname === homeHref;
  const renderBack = (showBack ?? !mono) && !isHome;

  const handleBack = useCallback(() => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push(homeHref);
    }
  }, [router, homeHref]);

  // Escape + focus trap while open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        return;
      }
      if (e.key !== "Tab" || !dialogRef.current) return;
      const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  // Scroll lock + focus in/out.
  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      document.body.style.overflow = "hidden";
      // Wait a frame so the dialog is mounted before focusing.
      const id = requestAnimationFrame(() => closeRef.current?.focus());
      return () => {
        cancelAnimationFrame(id);
        document.body.style.overflow = "";
      };
    }
    if (wasOpen.current) {
      wasOpen.current = false;
      triggerRef.current?.focus();
    }
    return undefined;
  }, [open]);

  const pill = mono
    ? "border-white/30 bg-white/10 hover:border-white/60 hover:bg-white/15"
    : "border-white/25 bg-gradient-to-r from-white/15 via-[#a855f7]/35 to-white/15 hover:border-white/45 hover:from-white/25 hover:via-[#a855f7]/45 hover:to-white/25 hover:shadow-[0_0_24px_rgba(168,85,247,0.45)]";

  const pillBase =
    "group relative overflow-hidden shrink-0 cursor-pointer font-mono flex items-center gap-2 rounded-full border backdrop-blur-xl px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white transition-all duration-300";

  const hideOnOpen = reduce
    ? {}
    : {
        initial: { y: 0 },
        animate: { y: open ? -100 : 0 },
        transition: { duration: 0.3, ease: [0.4, 0, 0.2, 1] as const },
      };

  const Logo = (
    <Image
      src={org.logos.primary}
      alt={org.name}
      width={150}
      height={40}
      priority
      className={cn("h-9 w-auto object-contain", mono && "grayscale")}
    />
  );

  const total = items.reduce((n, i) => n + 1 + (i.children?.length ?? 0), 0);
  const compact = total > 14;

  return (
    <>
      <nav
        className={cn(
          "sticky top-0 z-40 w-full border-b border-line bg-black/90 px-4 backdrop-blur sm:px-6 md:px-10",
          className,
        )}
        aria-label="Main navigation"
      >
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between sm:h-20">
          <motion.div {...hideOnOpen} className="flex shrink-0 items-center gap-2.5 sm:gap-3.5">
            {renderBack && (
              <button
                type="button"
                onClick={handleBack}
                aria-label="Go back to previous page"
                title="Back"
                className="group inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-2.5 font-mono text-[11px] uppercase tracking-wider text-neutral-300 transition-all hover:border-[#a855f7]/70 hover:bg-purple-950/40 hover:text-white sm:px-3"
              >
                <ArrowLeft
                  className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5"
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">Back</span>
              </button>
            )}
            <Link href={homeHref} className="flex items-center" aria-label={`${org.name} home`}>
              {Logo}
            </Link>
          </motion.div>

          {marquee && (mono || banner.enabled) && (
            <motion.div
              {...hideOnOpen}
              className="mx-4 hidden h-10 max-w-[700px] flex-1 items-center justify-center overflow-hidden px-4 md:flex lg:max-w-[780px]"
            >
              {mono ? (
                <BendingMarquee
                  items={items.map((item) => item.label.toUpperCase())}
                  itemRoutes={Object.fromEntries(
                    items.map((item) => [item.label.toUpperCase(), item.href]),
                  )}
                  panelHeight={38}
                  panelWidth={380}
                  bend={24}
                  depth={-35}
                  perspective={700}
                  fontSize={12}
                  fontWeight={500}
                  letterSpacing={1.5}
                  color="#ffffff"
                  bandColor="transparent"
                  bandPadding={4}
                  separator="✳"
                  pauseOnHover={true}
                  fit={false}
                  fontFamily='"Geist Mono Variable", monospace, sans-serif'
                />
              ) : (
                <BendingMarquee
                  items={[banner.text.toUpperCase()]}
                  itemRoutes={{ [banner.text.toUpperCase()]: banner.href || "/awards/nominate" }}
                  panelHeight={38}
                  panelWidth={420}
                  bend={22}
                  depth={-35}
                  perspective={700}
                  fontSize={12}
                  fontWeight={600}
                  letterSpacing={1.4}
                  color="#f5d0fe"
                  bandColor="transparent"
                  bandPadding={4}
                  separator="✦"
                  pauseOnHover={true}
                  fit={false}
                  fontFamily='"Geist Mono Variable", monospace, sans-serif'
                />
              )}
            </motion.div>
          )}

          <button
            ref={triggerRef}
            type="button"
            onClick={() => setOpen(true)}
            className={cn(pillBase, pill)}
            aria-label="Open navigation menu"
            aria-expanded={open}
            aria-haspopup="dialog"
            aria-controls="site-menu"
          >
            {!reduce && (
              <span
                className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-1000 group-hover:translate-x-full"
                aria-hidden="true"
              />
            )}
            <Menu className="relative z-10 h-4 w-4" aria-hidden="true" />
            <span className="relative z-10 inline font-medium">Menu</span>
          </button>
        </div>

        {/* Mobile running announcement strip */}
        {marquee && !mono && banner.enabled ? (
          <Link
            href={banner.href || "/awards/nominate"}
            className="-mx-4 flex items-center justify-center gap-2 border-t border-white/10 bg-purple-950/35 px-4 py-2 text-center font-mono text-[11px] font-medium leading-snug tracking-wide text-[#f5d0fe] transition hover:bg-purple-900/45 sm:-mx-6 md:hidden"
          >
            <span className="line-clamp-2">{banner.text}</span>
            <span aria-hidden="true" className="shrink-0 text-[#D50AE7]">&rarr;</span>
          </Link>
        ) : null}
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={dialogRef}
            id="site-menu"
            initial={{ opacity: reduce ? 1 : 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: reduce ? 1 : 0 }}
            transition={{ duration: reduce ? 0 : 0.3 }}
            className="fixed inset-0 z-50 bg-black/95 backdrop-blur-2xl"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
          >
            <div className="pointer-events-none fixed left-0 right-0 top-0 z-10 border-b border-white/10 bg-black/85 pt-[env(safe-area-inset-top)] backdrop-blur-md">
              <div className="mx-auto max-w-[1400px] px-4 sm:px-6 md:px-10">
                <div className="flex h-16 items-center justify-between sm:h-20">
                  <Link
                    href={homeHref}
                    onClick={close}
                    className="pointer-events-auto flex items-center"
                    aria-label={`${org.name} home`}
                  >
                    {Logo}
                  </Link>
                  <button
                    ref={closeRef}
                    type="button"
                    onClick={close}
                    className={cn(pillBase, pill, "pointer-events-auto")}
                    aria-label="Close navigation menu"
                  >
                    <X className="relative z-10 h-4 w-4" aria-hidden="true" />
                    <span className="relative z-10 inline font-medium">Close</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex h-[100dvh] flex-col overflow-y-auto pb-[max(3rem,env(safe-area-inset-bottom))] pt-[calc(5.5rem+env(safe-area-inset-top))]">
              <div className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col justify-between px-4 sm:px-6 md:px-10">
                <div className="my-auto py-8">
                  <ul
                    className={cn(
                      "grid gap-x-12",
                      compact ? "gap-y-6 md:grid-cols-2 xl:grid-cols-3" : "gap-y-2",
                    )}
                  >
                    {items.map((item, index) => (
                      <motion.li
                        key={`${item.label}-${item.href}`}
                        initial={reduce ? false : { opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduce ? undefined : { opacity: 0, y: -20 }}
                        transition={{
                          duration: reduce ? 0 : 0.4,
                          delay: reduce ? 0 : 0.15 + index * 0.05,
                          ease: EASE,
                        }}
                        className="py-2 sm:py-3"
                      >
                        <MenuEntry
                          item={item}
                          index={index}
                          mono={mono}
                          reduce={reduce}
                          compact={compact}
                          onNavigate={close}
                        />
                      </motion.li>
                    ))}
                  </ul>
                </div>

                <motion.footer
                  initial={reduce ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={reduce ? undefined : { opacity: 0 }}
                  transition={{ duration: reduce ? 0 : 0.4, delay: reduce ? 0 : 0.45 }}
                  className="flex flex-col gap-6 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="font-mono text-xs text-ink-muted">
                    <p className="font-bold text-ink">
                      {org.name} — <span className="font-normal text-ink-muted">{org.tagline}</span>
                    </p>
                    <p className="mt-0.5 font-light text-ink-faint">
                      {footerNote ?? `© ${new Date().getFullYear()} ${org.name}. All rights reserved.`}
                    </p>
                  </div>

                  <ul className="flex flex-wrap gap-4 font-mono text-xs uppercase tracking-wider text-ink-muted sm:gap-6">
                    {org.socials.map((social) => (
                      <li key={social.href}>
                        <a
                          href={social.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={cn(
                            "font-normal transition-colors",
                            mono ? "hover:text-white" : "hover:text-primary",
                          )}
                        >
                          {social.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </motion.footer>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function MenuEntry({
  item,
  index,
  mono,
  reduce,
  compact,
  onNavigate,
}: {
  item: NavItem;
  index: number;
  mono: boolean;
  reduce: boolean;
  compact: boolean;
  onNavigate: () => void;
}) {
  const size = compact
    ? "text-2xl sm:text-3xl lg:text-4xl"
    : "text-3xl sm:text-5xl md:text-6xl lg:text-7xl";
  const labelClass = cn(
    "block font-mono font-bold uppercase tracking-tight text-neutral-300 transition-colors duration-300",
    mono ? "group-hover:text-white" : "group-hover:text-transparent",
    size,
  );
  const groupId = `menu-group-${index}`;

  return (
    <div>
      <Link
        href={item.href}
        onClick={onNavigate}
        className="group inline-flex flex-col"
        aria-describedby={item.children ? groupId : undefined}
      >
        <span className="flex items-center gap-3">
          <span
            className={cn(
              "font-mono text-xs font-light tracking-widest text-zinc-500 transition-colors",
              mono ? "group-hover:text-zinc-200" : "group-hover:text-primary",
            )}
          >
            {String(index + 1).padStart(2, "0")}
          </span>
        </span>
        <span
          className={cn(
            "relative inline-block transition-all duration-300",
            !mono &&
              "bg-gradient-to-r from-white via-[#a855f7] to-white bg-clip-text text-transparent group-hover:drop-shadow-[0_0_16px_rgba(168,85,247,0.35)]",
          )}
        >
          {reduce ? (
            <span className={labelClass}>{item.label}</span>
          ) : (
            <StaggeredText
              text={item.label}
              as="span"
              segmentBy="chars"
              delay={35}
              duration={0.7}
              direction="top"
              blur={true}
              triggerOnHover={true}
              className={labelClass}
            />
          )}
        </span>
      </Link>

      {item.children && item.children.length > 0 && (
        <ul
          id={groupId}
          aria-label={`${item.label} pages`}
          className="mt-3 flex flex-wrap gap-x-4 gap-y-2 pl-2 sm:gap-x-5 sm:pl-7"
        >
          {item.children.map((child) => (
            <li key={`${child.label}-${child.href}`}>
              <Link
                href={child.href}
                onClick={onNavigate}
                className={cn(
                  "inline-block py-1.5 font-mono text-xs font-medium uppercase tracking-[0.14em] text-ink-muted transition-colors sm:text-sm sm:tracking-[0.2em]",
                  mono ? "hover:text-white" : "hover:text-[#d8b4fe]",
                )}
              >
                {child.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
