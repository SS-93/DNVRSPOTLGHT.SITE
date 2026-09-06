"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "motion/react";
import { Menu, X } from "lucide-react";
import { org } from "@/config/organization";
import BendingMarquee from "@/components/react-bits/bending-marquee";
import StaggeredText from "@/components/react-bits/staggered-text";

export interface MenuItem {
  label: string;
  href: string;
  image?: string;
  eyebrow?: string;
}

export interface TopNavItem {
  label: string;
  href: string;
}

export interface Navigation6Props {
  menuItems?: MenuItem[];
  topNavItems?: TopNavItem[];
}

const DEFAULT_MENU_ITEMS: MenuItem[] = [
  {
    label: "Spotlight Awards",
    eyebrow: "Annual Celebration",
    href: "/events/awards",
    image:
      "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=1200&auto=format&fit=crop",
  },
  {
    label: "Spotlight Connects",
    eyebrow: "Summer Series",
    href: "/events/spotlight-connects",
    image:
      "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?q=80&w=1200&auto=format&fit=crop",
  },
  {
    label: "The Artist Fund",
    eyebrow: "Direct Grant Support",
    href: "/artist-fund",
    image:
      "https://images.unsplash.com/photo-1460661419200-1a6cac68f2ae?q=80&w=1200&auto=format&fit=crop",
  },
  {
    label: "Get Involved",
    eyebrow: "Artists · Vendors · Volunteers",
    href: "/get-involved",
    image:
      "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?q=80&w=1200&auto=format&fit=crop",
  },
  {
    label: "About Us",
    eyebrow: "The Mission & Team",
    href: "/about",
    image:
      "https://images.unsplash.com/photo-1588668214407-6ea9a6d8c272?q=80&w=1200&auto=format&fit=crop",
  },
  {
    label: "Contact",
    eyebrow: "Inquiries & Connect",
    href: "/contact",
    image:
      "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=1200&auto=format&fit=crop",
  },
];

const DEFAULT_TOP_NAV_ITEMS: TopNavItem[] = [
  { label: "About", href: "/about" },
  { label: "Spotlight Connects", href: "/events/spotlight-connects" },
  { label: "Spotlight Awards", href: "/events/awards" },
  { label: "The Artist Fund", href: "/artist-fund" },
  { label: "Get Involved", href: "/get-involved" },
  { label: "Contact", href: "/contact" },
];

export function Navigation6({
  menuItems = DEFAULT_MENU_ITEMS,
  topNavItems = DEFAULT_TOP_NAV_ITEMS,
}: Navigation6Props) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isMenuOpen) {
        setIsMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isMenuOpen]);

  useEffect(() => {
    if (isMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMenuOpen]);

  return (
    <>
      <nav
        className="sticky top-0 z-40 w-full border-b border-line bg-black/90 px-6 backdrop-blur md:px-10"
        role="navigation"
        aria-label="Main navigation"
      >
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between sm:h-20">
          <motion.div
            initial={{ y: 0 }}
            animate={{ y: isMenuOpen ? -100 : 0 }}
            transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
            className="shrink-0"
          >
            <Link href="/" className="flex items-center outline-none" aria-label={org.name}>
              <Image
                src={org.logos.primary}
                alt={org.name}
                width={150}
                height={40}
                priority
                className="h-9 w-auto object-contain"
              />
            </Link>
          </motion.div>

          <motion.div
            className="hidden flex-1 items-center justify-center px-4 md:flex max-w-[700px] lg:max-w-[780px] h-10 overflow-hidden mx-4"
            initial={{ y: 0 }}
            animate={{ y: isMenuOpen ? -100 : 0 }}
            transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
          >
            <BendingMarquee
              items={topNavItems.map((item) => item.label.toUpperCase())}
              itemRoutes={Object.fromEntries(
                topNavItems.map((item) => [item.label.toUpperCase(), item.href]),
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
          </motion.div>

          <button
            onClick={() => setIsMenuOpen(true)}
            className="group relative overflow-hidden shrink-0 cursor-pointer font-mono flex items-center gap-2 rounded-full border border-white/25 bg-gradient-to-r from-white/15 via-[#a855f7]/35 to-white/15 backdrop-blur-xl px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white transition-all duration-300 hover:border-white/45 hover:from-white/25 hover:via-[#a855f7]/45 hover:to-white/25 hover:shadow-[0_0_24px_rgba(168,85,247,0.45)] outline-none"
            aria-label="Open navigation menu"
            aria-expanded={isMenuOpen}
          >
            {/* Subtle light sweep */}
            <span
              className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/30 to-transparent"
              aria-hidden="true"
            />
            <Menu className="relative z-10 h-4 w-4" />
            <span className="relative z-10 inline font-medium">Menu</span>
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {isMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="fixed inset-0 z-50 bg-black/95 backdrop-blur-2xl"
              role="dialog"
              aria-modal="true"
              aria-label="Navigation menu"
            >
              <div className="fixed left-0 right-0 top-0 z-10 pointer-events-none">
                <div className="mx-auto max-w-[1400px] px-6 md:px-10">
                  <div className="flex h-16 items-center justify-between sm:h-20">
                    <Link
                      href="/"
                      onClick={() => setIsMenuOpen(false)}
                      className="pointer-events-auto flex items-center outline-none"
                      aria-label={org.name}
                    >
                      <Image
                        src={org.logos.primary}
                        alt={org.name}
                        width={150}
                        height={40}
                        priority
                        className="h-9 w-auto object-contain"
                      />
                    </Link>

                    <button
                      onClick={() => setIsMenuOpen(false)}
                      className="group relative overflow-hidden cursor-pointer pointer-events-auto font-mono flex items-center gap-2 rounded-full border border-white/25 bg-gradient-to-r from-white/15 via-[#a855f7]/35 to-white/15 backdrop-blur-xl px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white transition-all duration-300 hover:border-white/45 hover:from-white/25 hover:via-[#a855f7]/45 hover:to-white/25 hover:shadow-[0_0_24px_rgba(168,85,247,0.45)] outline-none"
                      aria-label="Close navigation menu"
                    >
                      {/* Subtle light sweep */}
                      <span
                        className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                        aria-hidden="true"
                      />
                      <X className="relative z-10 h-4 w-4" />
                      <span className="relative z-10 inline font-medium">Close</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="h-screen overflow-y-auto pt-24 pb-12 flex flex-col">
                <div className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col justify-between px-6 md:px-10">
                  <div className="my-auto py-8">
                    <nav aria-label="Main menu">
                      {menuItems.map((item, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -20 }}
                          transition={{
                            duration: 0.4,
                            delay: 0.15 + index * 0.05,
                            ease: [0.25, 0.1, 0.25, 1],
                          }}
                          className={index === 0 ? "pb-2 sm:pb-3" : "py-2 sm:py-3"}
                        >
                          <Link
                            href={item.href}
                            onClick={() => setIsMenuOpen(false)}
                            className="group inline-flex flex-col outline-none"
                          >
                            <div className="flex items-center gap-3">
                              <span className="font-mono text-xs font-light tracking-widest text-zinc-500 transition-colors group-hover:text-amber-400/90">
                                {String(index + 1).padStart(2, "0")}
                              </span>
                              {item.eyebrow && (
                                <span className="font-mono text-[11px] font-light uppercase tracking-[0.28em] text-ink-faint transition-colors group-hover:text-amber-300/90">
                                  {item.eyebrow}
                                </span>
                              )}
                            </div>
                            <div className="relative inline-block bg-gradient-to-r from-white via-[#fb923c] to-white bg-clip-text text-transparent group-hover:drop-shadow-[0_0_16px_rgba(249,115,22,0.35)] transition-all duration-300">
                              <StaggeredText
                                text={item.label}
                                as="span"
                                segmentBy="chars"
                                delay={35}
                                duration={0.7}
                                direction="top"
                                blur={true}
                                triggerOnHover={true}
                                className="block font-mono text-3xl font-bold uppercase tracking-tight text-neutral-300 transition-colors duration-300 group-hover:text-transparent sm:text-5xl md:text-6xl lg:text-7xl"
                              />
                            </div>
                          </Link>
                        </motion.div>
                      ))}
                    </nav>
                  </div>

                  <motion.footer
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.4, delay: 0.45 }}
                    className="flex flex-col gap-6 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="font-mono text-xs text-ink-muted">
                      <p className="font-bold text-ink">
                        {org.name} — <span className="font-normal text-ink-muted">{org.tagline}</span>
                      </p>
                      <p className="mt-0.5 font-light text-ink-faint">
                        © {new Date().getFullYear()} {org.name}. All rights reserved.
                      </p>
                    </div>

                    <nav aria-label="Footer navigation">
                      <ul className="flex flex-wrap gap-4 sm:gap-6 font-mono text-xs uppercase tracking-wider text-ink-muted">
                        {org.socials.map((social) => (
                          <li key={social.href}>
                            <a
                              href={social.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-normal transition-colors hover:font-medium hover:text-primary outline-none"
                            >
                              {social.label}
                            </a>
                          </li>
                        ))}
                        <li>
                          <Link
                            href="/contact"
                            onClick={() => setIsMenuOpen(false)}
                            className="font-normal transition-colors hover:font-medium hover:text-primary outline-none"
                          >
                            Get in touch
                          </Link>
                        </li>
                      </ul>
                    </nav>
                  </motion.footer>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

export default Navigation6;
