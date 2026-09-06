import { spotlightConnectsDates, type EventDate } from "@/config/content";

export interface BillRow extends EventDate {
  /** The show has finished — struck through on the bill. */
  played: boolean;
  /** The soonest show that hasn't finished — the only actionable row. */
  isNext: boolean;
  /** "06.18" — numeric form derived from startsAt, for the bill's date column. */
  numeric: string;
}

export interface SeasonState {
  rows: BillRow[];
  next: BillRow | null;
  /** True once every date in the season has passed — drives the between-seasons
   *  empty state, which this season hits right after the Sep 17 show. */
  betweenSeasons: boolean;
}

/**
 * "2026-06-18T19:00:00-06:00" -> "06.18"
 *
 * Read straight off the string rather than via a Date. The timestamp is already
 * written in Denver time, and a 7pm MDT show is 1am UTC the *following* day —
 * so going through UTC getters (or the host's local zone) renders every date
 * one day late.
 */
function numericDate(iso: string): string {
  const [, month, day] = iso.slice(0, 10).split("-");
  return `${month}.${day}`;
}

/**
 * Split the configured season into played / upcoming.
 *
 * A show counts as played once its end time has passed, so the bill keeps
 * showing tonight's date as "next" while the show is actually happening.
 *
 * `now` is injectable so this stays testable and so callers control the clock.
 * The homepage revalidates hourly, which is plenty for a value that changes
 * four times a season.
 */
export function getSeasonState(now: Date = new Date()): SeasonState {
  const sorted = [...spotlightConnectsDates].sort(
    (a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt),
  );

  const nextIndex = sorted.findIndex((e) => Date.parse(e.endsAt) > now.getTime());

  const rows: BillRow[] = sorted.map((event, i) => ({
    ...event,
    played: nextIndex === -1 || i < nextIndex,
    isNext: i === nextIndex,
    numeric: numericDate(event.startsAt),
  }));

  return {
    rows,
    next: rows.find((r) => r.isNext) ?? null,
    betweenSeasons: nextIndex === -1,
  };
}
