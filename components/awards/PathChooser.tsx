import { cn } from "@/lib/utils";
import Hero3DCard from "./Hero3DCard";

/**
 * The awards funnel's first fork, on the homepage hero:
 *   left  · Submit a Category  (suggest a category for the show — hidden when paused)
 *   right · Nominate            (yourself or someone else, treated the same)
 *   below · Submit to Perform   (separate performer flow)
 *
 * All cards feature interactive 3D perspective tilt, cursor glare tracking,
 * and live pulsating status badges.
 */
const PATHS = [
  {
    key: "suggest",
    eyebrow: "01 · Categories",
    title: "Submit a Category",
    body: "Think the show is missing an award? Propose a category for the 4th Annual and tell us who it would honor.",
    cta: "Suggest a category",
    href: "/awards/suggest",
    live: true,
    lotteryDirection: "edges" as const,
    lotteryInterval: 6.4,
    lotteryDuration: 0.55,
    lotteryStagger: 0.05,
    lotteryAccentColor: "#d8b4fe",
  },
  {
    key: "nominate",
    eyebrow: "02 · Nominations",
    title: "Nominate",
    body: "Yourself, your band, your venue, or someone you admire. Every nomination is reviewed the same way.",
    cta: "Start a nomination",
    href: "/awards/nominate",
    live: true,
    lotteryDirection: "left" as const,
    lotteryInterval: 5.2,
    lotteryDuration: 0.48,
    lotteryStagger: 0.065,
    lotteryAccentColor: "#d50ae7",
  },
] as const;

const PERFORM = {
  eyebrow: "03 · On stage",
  title: "Submit to Perform",
  body: "Want to play the ceremony? Performers apply through a separate flow: your act, links and availability.",
  cta: "Apply to perform",
  href: "/get-involved/performers",
  live: false,
  lotteryDirection: "right" as const,
  lotteryInterval: 7.5,
  lotteryDuration: 0.58,
  lotteryStagger: 0.045,
  lotteryAccentColor: "#a855f7",
};

export default function PathChooser({
  className,
  categorySubmissionsEnabled = true,
}: {
  className?: string;
  categorySubmissionsEnabled?: boolean;
}) {
  const visiblePaths = categorySubmissionsEnabled
    ? PATHS
    : PATHS.filter((p) => p.key !== "suggest");
  const singleTopCard = visiblePaths.length === 1;

  return (
    <nav aria-label="Take part in the Awards" className={cn("w-full", className)}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {visiblePaths.map((p) => (
          <Hero3DCard
            key={p.key}
            eyebrow={singleTopCard ? "01 · Nominations" : p.eyebrow}
            title={p.title}
            body={p.body}
            cta={p.cta}
            href={p.href}
            live={p.live}
            horizontal={singleTopCard}
            className={singleTopCard ? "sm:col-span-2" : undefined}
            lotteryDirection={p.lotteryDirection}
            lotteryInterval={p.lotteryInterval}
            lotteryDuration={p.lotteryDuration}
            lotteryStagger={p.lotteryStagger}
            lotteryAccentColor={p.lotteryAccentColor}
          />
        ))}

        <Hero3DCard
          eyebrow={singleTopCard ? "02 · On stage" : PERFORM.eyebrow}
          title={PERFORM.title}
          body={PERFORM.body}
          cta={PERFORM.cta}
          href={PERFORM.href}
          live={PERFORM.live}
          horizontal
          className="sm:col-span-2"
          lotteryDirection={PERFORM.lotteryDirection}
          lotteryInterval={PERFORM.lotteryInterval}
          lotteryDuration={PERFORM.lotteryDuration}
          lotteryStagger={PERFORM.lotteryStagger}
          lotteryAccentColor={PERFORM.lotteryAccentColor}
        />
      </div>
    </nav>
  );
}
