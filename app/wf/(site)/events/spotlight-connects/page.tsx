import type { Metadata } from "next";
import {
  WfBox,
  WfButton,
  WfField,
  WfImage,
  WfNote,
  WfPageTitle,
  WfSection,
} from "@/components/wireframe";

export const metadata: Metadata = { title: "W12 Spotlight Connects" };

const SHOWS = [
  { date: "May 21", venue: "Number 38", time: "7:00 PM", status: "Past show", headliner: "Marcus Delray" },
  { date: "Jun 18", venue: "Larimer Lounge", time: "8:00 PM", status: "Past show", headliner: "Sofia Vega" },
  { date: "Jul 16", venue: "Levitt Pavilion", time: "6:30 PM", status: "Past show", headliner: "Denver Cypher Collective" },
  { date: "Aug 20", venue: "Number 38", time: "7:00 PM", status: "Past show", headliner: "Lila Frost & The Lows" },
  { date: "Sep 17", venue: "Number 38", time: "7:00 PM", status: "Next show", headliner: "Spotlight Season Finale" },
];

export default function W12SpotlightConnects() {
  return (
    <>
      <WfSection>
        <WfPageTitle
          eyebrow="Live Showcase Series"
          title="Spotlight Connects"
          description="Denver Spotlight's monthly live music, open mic, and cultural gathering. Illuminating local creators across iconic Denver stages."
        />

        {/* FACADE / HERO CALLOUT */}
        <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr] items-center">
          <div className="relative">
            <WfImage label="Stage Video Loop · Live at Number 38" ratio="16/9" />
            <div className="mt-3 flex items-center justify-between text-caption font-mono text-zinc-500">
              <span>Denver, CO · All Ages Free Event</span>
              <span>In-person open mic signups</span>
            </div>
          </div>

          <WfBox label="Next Showcase · Season Finale" className="border-zinc-500">
            <span className="font-mono text-xs uppercase tracking-wider text-zinc-400">
              September 17th · 7:00 PM
            </span>
            <h3 className="mt-2 font-heading text-title text-zinc-100">Number 38 · RiNo</h3>
            <p className="mt-2 text-body text-zinc-300">
              Free to attend. Curated showcase followed by public community open mic. Featuring nominated artists
              and live visual art installations.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <WfButton href="#rsvp">RSVP For Free &rarr;</WfButton>
              <WfButton href="https://partiful.com" variant="secondary">
                View on Partiful
              </WfButton>
            </div>
          </WfBox>
        </div>
      </WfSection>

      {/* SEASON BILL */}
      <WfSection eyebrow="2026 Schedule" title="Season Showcase Bill">
        <div className="divide-y divide-zinc-800 rounded-card border border-zinc-700 bg-zinc-950">
          {SHOWS.map((s) => (
            <div key={s.date} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-start sm:items-center gap-4">
                <span className="w-20 font-mono text-sm font-medium text-zinc-200">{s.date}</span>
                <div>
                  <h4 className="font-heading text-title text-zinc-100">{s.headliner}</h4>
                  <p className="font-mono text-xs text-zinc-400">
                    {s.venue} · {s.time}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={`font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded border ${s.status === "Next show" ? "border-zinc-200 text-zinc-100 bg-zinc-900" : "border-zinc-800 text-zinc-500"}`}>
                  {s.status}
                </span>
                {s.status === "Next show" && (
                  <WfButton href="#rsvp" size="sm">RSVP</WfButton>
                )}
              </div>
            </div>
          ))}
        </div>
      </WfSection>

      {/* RSVP SECTION */}
      <WfSection id="rsvp" narrow>
        <WfPageTitle
          eyebrow="Community RSVP"
          title="Attend Spotlight Connects"
          description="Free entry. RSVP helps our venue partners staff sound, bar, and seating."
        />

        <WfBox label="RSVP Form">
          <div className="grid gap-4 sm:grid-cols-2">
            <WfField label="Full Name" name="name" placeholder="Your name" required />
            <WfField label="Email Address" name="email" type="email" placeholder="you@example.com" required />
          </div>
          <div className="mt-4">
            <WfField
              as="select"
              label="Are you an artist interested in open mic?"
              name="open_mic"
              options={[
                { value: "attendee", label: "Just attending / audience" },
                { value: "musician", label: "Musician / Singer / Band" },
                { value: "poet", label: "Spoken word / Poet" },
                { value: "visual", label: "Visual artist / Live painter" },
              ]}
            />
          </div>
          <div className="mt-6 flex items-center justify-between">
            <WfButton href="/wf/events/spotlight-connects?rsvp=done">
              Complete Free RSVP &rarr;
            </WfButton>
            <p className="text-caption text-zinc-500">
              Signups for live performance happen in person at 6:30 PM.
            </p>
          </div>
        </WfBox>

        <div className="mt-8">
          <WfNote kind="behaviour">
            Per locked decision L1 &amp; L3: The real Connects page lives at <code>/events/spotlight-connects</code>,
            preserving all existing headliners, videos, and Partiful RSVP integrations.
          </WfNote>
        </div>
      </WfSection>
    </>
  );
}
