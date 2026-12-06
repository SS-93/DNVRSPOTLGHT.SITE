"use client";

import { useState } from "react";
import Link from "next/link";
import { Award, Sparkles, Globe, ExternalLink, Calendar } from "lucide-react";
import type { HallOfFameInductee } from "@/lib/actions/hall-of-fame";

export default function HallOfFameClient({
  inductees,
  isCuratedDefault,
}: {
  inductees: HallOfFameInductee[];
  isCuratedDefault: boolean;
}) {
  const years = Array.from(new Set(inductees.map((i) => i.year))).sort((a, b) => b - a);
  const [selectedYear, setSelectedYear] = useState<number | "all">("all");

  const filtered = selectedYear === "all" ? inductees : inductees.filter((i) => i.year === selectedYear);

  return (
    <div className="space-y-12">
      {/* Hero with Visual Globe Aesthetics */}
      <div className="relative overflow-hidden rounded-3xl border border-purple-500/30 bg-gradient-to-b from-purple-950/30 via-neutral-950 to-black p-8 sm:p-12 lg:p-16 text-center">
        {/* Animated Background Atmosphere */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(168,85,247,0.25),transparent_70%)] pointer-events-none" />
        
        {/* Globe 3D Visual Centerpiece */}
        <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full border border-purple-500/40 bg-purple-950/40 shadow-[0_0_50px_rgba(168,85,247,0.4)] animate-pulse">
          <Globe className="h-12 w-12 text-purple-300" />
        </div>

        <div className="relative space-y-4 max-w-3xl mx-auto">
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.3em] text-[#a855f7]">
            The Permanent Pantheon
          </span>
          <h1 className="font-heading text-4xl font-extrabold tracking-tight sm:text-6xl text-white">
            Hall of Fame
          </h1>
          <p className="text-base text-neutral-300 sm:text-lg leading-relaxed">
            The cultural icons, independent room visionaries, and boundary-pushing artists who have won Denver Spotlight Honors and shaped the creative destiny of the Mile High City.
          </p>
        </div>

        {isCuratedDefault ? (
          <div className="relative mt-8 inline-block rounded-full border border-purple-500/30 bg-black/60 px-4 py-1.5 font-mono text-xs text-purple-200">
            Staff can invite award winners via{" "}
            <Link href="/backstage/hall-of-fame" className="font-bold text-white underline underline-offset-4">
              Backstage &rarr; Hall of Fame
            </Link>{" "}
            to publish verified inductee profiles.
          </div>
        ) : null}
      </div>

      {/* Year Filter Pill Bar */}
      {years.length > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-2 border-b border-white/10 pb-6">
          <button
            type="button"
            onClick={() => setSelectedYear("all")}
            className={`rounded-full px-5 py-2 font-mono text-xs uppercase tracking-wider transition ${
              selectedYear === "all"
                ? "bg-[#a855f7] text-black font-bold shadow-[0_0_16px_rgba(168,85,247,0.4)]"
                : "border border-white/15 bg-white/5 text-neutral-300 hover:text-white"
            }`}
          >
            All Honorees ({inductees.length})
          </button>
          {years.map((yr) => (
            <button
              key={yr}
              type="button"
              onClick={() => setSelectedYear(yr)}
              className={`rounded-full px-5 py-2 font-mono text-xs uppercase tracking-wider transition ${
                selectedYear === yr
                  ? "bg-[#a855f7] text-black font-bold shadow-[0_0_16px_rgba(168,85,247,0.4)]"
                  : "border border-white/15 bg-white/5 text-neutral-300 hover:text-white"
              }`}
            >
              {yr} Class
            </button>
          ))}
        </div>
      )}

      {/* Inductees Pantheon Grid */}
      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-neutral-950/80 p-6 transition duration-300 hover:border-purple-500/60 hover:shadow-[0_0_30px_rgba(168,85,247,0.25)]"
          >
            <div className="space-y-4">
              {/* Portrait & Laurel Ribbon */}
              <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-neutral-900 border border-white/10">
                <img
                  src={item.portraitUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80"}
                  alt={item.artistName}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  loading="lazy"
                />
                <div className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-black/80 px-3 py-1 font-mono text-[11px] font-bold text-amber-300 border border-amber-400/40 shadow">
                  <Award className="h-3.5 w-3.5 text-amber-400" />
                  <span>{item.year} Winner</span>
                </div>
              </div>

              {/* Category & Artist Identity */}
              <div className="space-y-1">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#a855f7]">
                  {item.categoryName}
                </span>
                <h2 className="font-heading text-2xl font-bold text-white group-hover:text-purple-200 transition">
                  {item.artistName}
                </h2>
                {item.discipline && (
                  <p className="font-mono text-xs text-neutral-400">{item.discipline}</p>
                )}
              </div>

              {/* Bio & Quote */}
              <p className="text-sm text-neutral-300 leading-relaxed line-clamp-4">
                {item.bio}
              </p>

              {item.quote && (
                <blockquote className="border-l-2 border-purple-500 pl-3 text-xs italic text-neutral-400">
                  &ldquo;{item.quote}&rdquo;
                </blockquote>
              )}
            </div>

            {/* Links */}
            {item.links && item.links.length > 0 && (
              <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap gap-2">
                {item.links.map((link) => (
                  <a
                    key={link.label}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-neutral-700 bg-neutral-900 px-3 py-1 text-xs text-neutral-300 hover:border-purple-400 hover:text-white transition"
                  >
                    <span>{link.label}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
