// Lightweight EPG for the FIFA World Cup using TheSportsDB's free API.
// We treat "live now" as any match whose strStatus is one of the in-progress
// codes, OR — as a fallback when status hasn't been updated — whose kickoff
// is within the last 2h15m.

export type WcMatch = {
  id: string;
  kickoff: Date;
  home: string;
  away: string;
  homeBadge?: string;
  awayBadge?: string;
  status: string;
  homeScore: string | null;
  awayScore: string | null;
  venue?: string;
  group?: string;
  isLive: boolean;
  isFinished: boolean;
};

const LIVE_STATUSES = new Set([
  "1H", "2H", "HT", "ET", "BT", "P", "LIVE", "Live", "In Play",
]);
const FINISHED_STATUSES = new Set(["FT", "AET", "PEN", "Match Finished"]);

function toDateUTC(d: Date) {
  return d.toISOString().slice(0, 10);
}

export async function fetchWorldCupMatches(): Promise<WcMatch[]> {
  const now = new Date();
  // Fetch yesterday → tomorrow (UTC) so we catch timezone-overlapping games.
  const days = [-1, 0, 1].map((delta) => {
    const d = new Date(now);
    d.setUTCDate(d.getUTCDate() + delta);
    return toDateUTC(d);
  });

  const results = await Promise.all(
    days.map((day) =>
      fetch(
        `https://www.thesportsdb.com/api/v1/json/3/eventsday.php?d=${day}&s=Soccer`,
      )
        .then((r) => (r.ok ? r.json() : { events: [] }))
        .catch(() => ({ events: [] })),
    ),
  );

  const seen = new Set<string>();
  const matches: WcMatch[] = [];
  for (const r of results) {
    for (const e of r?.events ?? []) {
      if (!e?.strLeague || !/world cup/i.test(e.strLeague)) continue;
      if (seen.has(e.idEvent)) continue;
      seen.add(e.idEvent);
      const kickoff = new Date(e.strTimestamp + "Z");
      const status = String(e.strStatus ?? "NS");
      const sinceKick = (now.getTime() - kickoff.getTime()) / 60000; // minutes
      const inWindow = sinceKick >= 0 && sinceKick <= 135;
      const isFinished = FINISHED_STATUSES.has(status);
      const isLive =
        !isFinished && (LIVE_STATUSES.has(status) || (status === "NS" ? false : inWindow));
      matches.push({
        id: e.idEvent,
        kickoff,
        home: e.strHomeTeam,
        away: e.strAwayTeam,
        homeBadge: e.strHomeTeamBadge,
        awayBadge: e.strAwayTeamBadge,
        status,
        homeScore: e.intHomeScore,
        awayScore: e.intAwayScore,
        venue: e.strVenue,
        group: e.strGroup,
        isLive,
        isFinished,
      });
    }
  }
  matches.sort((a, b) => a.kickoff.getTime() - b.kickoff.getTime());
  return matches;
}
