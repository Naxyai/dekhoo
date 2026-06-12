import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { fetchCategories, fetchChannels, type Channel } from "@/lib/queries";
import { ChannelCard } from "@/components/ChannelCard";
import { fetchWorldCupMatches } from "@/lib/world-cup-epg";
import { Trophy, Radio, Globe2, Newspaper, Sparkles, Circle, Clock, ExternalLink, AlertTriangle } from "lucide-react";

export const Route = createFileRoute("/_authenticated/world-cup")({
  head: () => ({
    meta: [
      { title: "FIFA World Cup Live Hub — Dekhoo" },
      { name: "description", content: "Watch FIFA World Cup matches live for free. Official FIFA+ feeds, Alkass, beIN Sports, Barca TV, Real Madrid TV, CazéTV, Arryadia and more — all in one hub." },
      { property: "og:title", content: "FIFA World Cup Live Hub — Dekhoo" },
      { property: "og:description", content: "Every World Cup-friendly free channel in one place. Live matches, classics, and 24/7 football coverage." },
    ],
  }),
  component: WorldCupHub,
});

// Curated groups – matched by case-insensitive name patterns
const GROUPS: { key: string; title: string; subtitle: string; icon: typeof Trophy; patterns: RegExp[] }[] = [
  {
    key: "official",
    title: "Official FIFA Feeds",
    subtitle: "Free 24/7 World Cup coverage from FIFA",
    icon: Sparkles,
    patterns: [/^fifa\+/i, /^fifa tv/i, /fifa world cup/i, /fifa\s*women/i, /fifa\s*futsal/i],
  },
  {
    key: "bangladesh",
    title: "Bangladesh — World Cup Broadcasters",
    subtitle: "Free-to-air channels showing FIFA matches in Bangladesh",
    icon: Trophy,
    patterns: [/^btv/i, /maasranga/i, /^t ?sports/i, /^gazi/i, /^jamuna/i],
  },
  {
    key: "qatar",
    title: "Qatar — Alkass (Host Broadcaster)",
    subtitle: "Alkass channels carry many matches free-to-air",
    icon: Trophy,
    patterns: [/^alkass/i, /^al kass/i],
  },
  {
    key: "bein",
    title: "beIN SPORTS",
    subtitle: "Free XTRA feeds with live football coverage",
    icon: Radio,
    patterns: [/^bein/i],
  },
  {
    key: "global",
    title: "International Free-to-Air",
    subtitle: "Broadcasters known to stream World Cup matches free",
    icon: Globe2,
    patterns: [
      /arryadia/i, /^cazé?tv/i, /^tudn/i, /^tv\s*public/i, /^rtve/i,
      /bahrain sports/i, /al iraqi/i, /ksa sport/i, /jordan sport/i,
      /dd sport/i, /tvri sport/i, /africa\s*24\s*sport/i, /qazsport/i,
      /trt\s*spor/i,
    ],
  },
  {
    key: "clubs",
    title: "Club & League Channels",
    subtitle: "Behind-the-scenes from World Cup stars",
    icon: Trophy,
    patterns: [/barca tv/i, /real madrid/i, /mutv/i, /^esport3/i, /gol\s*classics/i, /gol\s*tv/i, /sportitalia/i],
  },
  {
    key: "247",
    title: "24/7 Football & Sport",
    subtitle: "Highlights, analysis and replays around the clock",
    icon: Radio,
    patterns: [
      /pluto\s*tv\s*sport/i, /stadium/i, /sportsgrid/i, /sports?\s*hq/i,
      /fubo\s*sports/i, /fox\s*sport/i, /espn8/i, /the\s*ocho/i,
      /red bull tv/i, /viaplay/i, /tennis channel/i, /^9xm/i,
    ],
  },
  {
    key: "news",
    title: "World Cup News & Analysis",
    subtitle: "Live news channels covering every match",
    icon: Newspaper,
    patterns: [
      /^bbc news/i, /sky news/i, /al jazeera/i, /^cgtn/i, /^dw /i,
      /^france 24/i, /^trt world/i, /^euronews/i, /nhk world/i,
    ],
  },
];

function groupChannels(channels: Channel[]) {
  const seen = new Set<string>();
  const result: { meta: (typeof GROUPS)[number]; items: Channel[] }[] = [];
  for (const g of GROUPS) {
    const items = channels.filter((c) => {
      if (seen.has(c.id)) return false;
      return g.patterns.some((re) => re.test(c.name));
    });
    items.forEach((c) => seen.add(c.id));
    if (items.length) result.push({ meta: g, items });
  }
  return result;
}

function WorldCupHub() {
  const channelsQ = useQuery({ queryKey: ["channels"], queryFn: fetchChannels });
  const categoriesQ = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const matchesQ = useQuery({
    queryKey: ["wc-matches"],
    queryFn: fetchWorldCupMatches,
    refetchInterval: 60_000,
    staleTime: 30_000,
  });
  const [liveOnly, setLiveOnly] = useState(false);

  const all = channelsQ.data ?? [];
  const sportsCat = (categoriesQ.data ?? []).find((c) => c.slug === "sports");
  const newsCat = (categoriesQ.data ?? []).find((c) => c.slug === "news");

  const pool = all.filter(
    (c) =>
      c.category_id === sportsCat?.id ||
      c.category_id === newsCat?.id ||
      /fifa/i.test(c.name),
  );

  const allGroups = groupChannels(pool);
  // Channel groups that actually carry live FIFA matches (exclude pure news/analysis & news category)
  const LIVE_KEYS = new Set(["official", "bangladesh", "qatar", "bein", "global", "clubs", "247"]);
  const groups = liveOnly ? allGroups.filter((g) => LIVE_KEYS.has(g.meta.key)) : allGroups;
  const groupedIds = new Set(allGroups.flatMap((g) => g.items.map((i) => i.id)));
  const moreSports = liveOnly
    ? []
    : pool.filter((c) => !groupedIds.has(c.id) && c.category_id === sportsCat?.id);

  const featuredCount = allGroups.reduce((n, g) => n + g.items.length, 0);

  const matches = matchesQ.data ?? [];
  const liveMatches = matches.filter((m) => m.isLive);
  const upcoming = matches.filter(
    (m) => !m.isLive && !m.isFinished && m.kickoff.getTime() > Date.now(),
  );
  const nextMatch = upcoming[0];
  const hasLive = liveMatches.length > 0;

  return (
    <div className="space-y-10">
      {/* Hero */}
      <section
        className="rounded-3xl p-6 md:p-12 relative overflow-hidden"
        style={{ background: "var(--gradient-card)" }}
      >
        <div
          className="absolute inset-0 opacity-40 pointer-events-none"
          style={{ background: "var(--gradient-primary)" }}
        />
        <div className="relative max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass text-xs font-semibold uppercase tracking-wider mb-4">
            <Trophy className="size-3.5 text-primary" /> FIFA World Cup · Live Hub
          </div>
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight mb-3">
            Every World Cup match. Every angle. Free.
          </h1>
          <p className="text-muted-foreground md:text-lg max-w-2xl">
            We've grouped {featuredCount} channels known to carry FIFA World Cup
            matches, highlights, news and analysis — from the official FIFA+
            feed to Alkass, beIN, CazéTV, Arryadia and more.
          </p>
          <div className="flex flex-wrap gap-2 mt-5">
            <button
              onClick={() => setLiveOnly((v) => !v)}
              className={`px-3 py-1.5 rounded-full text-sm font-semibold flex items-center gap-2 transition-colors border ${
                liveOnly
                  ? "bg-red-500 text-white border-red-500"
                  : "glass border-transparent hover:bg-red-500/10"
              }`}
              aria-pressed={liveOnly}
            >
              <Circle className={`size-2.5 ${hasLive ? "fill-red-500 text-red-500 animate-pulse" : "fill-muted-foreground text-muted-foreground"} ${liveOnly ? "fill-white text-white" : ""}`} />
              Live now
              {hasLive && (
                <span className={`ml-1 px-1.5 rounded-full text-[10px] ${liveOnly ? "bg-white/25" : "bg-red-500/20 text-red-400"}`}>
                  {liveMatches.length}
                </span>
              )}
            </button>
            {GROUPS.filter((g) => allGroups.some((x) => x.meta.key === g.key)).map((g) => (
              <a
                key={g.key}
                href={`#${g.key}`}
                className="px-3 py-1.5 rounded-full text-sm font-medium glass hover:bg-primary/10 transition-colors"
              >
                {g.title}
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Live / next match EPG strip */}
      {(hasLive || nextMatch || matchesQ.isLoading) && (
        <section className="rounded-2xl glass p-4 md:p-5">
          {matchesQ.isLoading && (
            <p className="text-sm text-muted-foreground">Checking the FIFA schedule…</p>
          )}
          {!matchesQ.isLoading && hasLive && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-semibold text-red-400">
                <Circle className="size-2.5 fill-red-500 text-red-500 animate-pulse" /> Live now · FIFA World Cup
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                {liveMatches.map((m) => (
                  <MatchRow key={m.id} match={m} />
                ))}
              </div>
            </div>
          )}
          {!matchesQ.isLoading && !hasLive && nextMatch && (
            <div className="flex items-center gap-3 text-sm">
              <Clock className="size-4 text-primary shrink-0" />
              <span className="text-muted-foreground">Next match:</span>
              <span className="font-semibold truncate">
                {nextMatch.home} vs {nextMatch.away}
              </span>
              <span className="text-muted-foreground ml-auto whitespace-nowrap">
                {nextMatch.kickoff.toLocaleString(undefined, {
                  weekday: "short",
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </span>
            </div>
          )}
        </section>
      )}

      {liveOnly && !hasLive && !matchesQ.isLoading && (
        <p className="text-center text-muted-foreground py-12 glass rounded-2xl">
          No FIFA World Cup match is live right now. Turn off the{" "}
          <button onClick={() => setLiveOnly(false)} className="text-primary underline">
            Live now
          </button>{" "}
          filter to browse all World Cup channels.
        </p>
      )}

      {/* EPG grid view */}
      {matches.length > 0 && <EpgGrid matches={matches} />}



      {channelsQ.isLoading && (
        <p className="text-center text-muted-foreground py-12">Loading channels…</p>
      )}

      {!channelsQ.isLoading && groups.length === 0 && (
        <p className="text-center text-muted-foreground py-12 glass rounded-2xl">
          No World Cup channels found. Add some from{" "}
          <Link to="/admin" className="text-primary underline">
            Admin
          </Link>
          .
        </p>
      )}

      {/* Groups */}
      {groups.map(({ meta, items }) => {
        const Icon = meta.icon;
        return (
          <section key={meta.key} id={meta.key} className="scroll-mt-24">
            <div className="flex items-end justify-between gap-4 mb-4">
              <div>
                <h2 className="text-xl md:text-2xl font-bold flex items-center gap-2">
                  <Icon className="size-5 text-primary" />
                  {meta.title}
                </h2>
                <p className="text-sm text-muted-foreground mt-1">{meta.subtitle}</p>
              </div>
              <span className="text-xs text-muted-foreground whitespace-nowrap">
                {items.length} channel{items.length === 1 ? "" : "s"}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {items.map((c) => (
                <ChannelCard key={c.id} channel={c} />
              ))}
              {meta.key === "bangladesh" && <TSportsFallbackCard />}
            </div>
          </section>
        );
      })}

      {/* Other sports as fallback */}
      {moreSports.length > 0 && (
        <section id="more" className="scroll-mt-24">
          <div className="flex items-end justify-between gap-4 mb-4">
            <div>
              <h2 className="text-xl md:text-2xl font-bold flex items-center gap-2">
                <Radio className="size-5 text-primary" />
                More Sports Channels
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                Other live sports feeds in your library
              </p>
            </div>
            <span className="text-xs text-muted-foreground whitespace-nowrap">
              {moreSports.length} channels
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {moreSports.map((c) => (
              <ChannelCard key={c.id} channel={c} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function MatchRow({ match }: { match: import("@/lib/world-cup-epg").WcMatch }) {
  const score =
    match.homeScore != null && match.awayScore != null
      ? `${match.homeScore} – ${match.awayScore}`
      : "vs";
  return (
    <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-background/40">
      {match.homeBadge && <img src={match.homeBadge} alt="" className="size-6 rounded" loading="lazy" />}
      <span className="font-medium truncate">{match.home}</span>
      <span className="text-xs font-bold px-2 py-0.5 rounded bg-red-500/15 text-red-400 whitespace-nowrap">
        {score}
      </span>
      <span className="font-medium truncate">{match.away}</span>
      {match.awayBadge && <img src={match.awayBadge} alt="" className="size-6 rounded ml-auto" loading="lazy" />}
    </div>
  );
}

function EpgGrid({ matches }: { matches: import("@/lib/world-cup-epg").WcMatch[] }) {
  // Group matches by local date
  const byDay = new Map<string, typeof matches>();
  for (const m of matches) {
    const key = m.kickoff.toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
    const arr = byDay.get(key) ?? [];
    arr.push(m);
    byDay.set(key, arr);
  }
  const days = Array.from(byDay.entries());
  const [activeDay, setActiveDay] = useState(days[0]?.[0] ?? "");
  const current = byDay.get(activeDay) ?? days[0]?.[1] ?? [];

  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-bold flex items-center gap-2">
            <Clock className="size-5 text-primary" /> Match schedule
          </h2>
          <p className="text-sm text-muted-foreground mt-1">EPG grid · live, upcoming and recent fixtures</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {days.map(([day, items]) => (
          <button
            key={day}
            onClick={() => setActiveDay(day)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
              activeDay === day
                ? "bg-primary text-primary-foreground border-primary"
                : "glass border-transparent hover:bg-primary/10"
            }`}
          >
            {day} <span className="opacity-60">· {items.length}</span>
          </button>
        ))}
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {current.map((m) => (
          <EpgCell key={m.id} match={m} />
        ))}
      </div>
    </section>
  );
}

function EpgCell({ match: m }: { match: import("@/lib/world-cup-epg").WcMatch }) {
  const time = m.kickoff.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const score =
    m.homeScore != null && m.awayScore != null ? `${m.homeScore} – ${m.awayScore}` : null;
  const statusLabel = m.isLive
    ? "LIVE"
    : m.isFinished
      ? "FT"
      : time;
  return (
    <div
      className={`rounded-xl p-3 border transition-colors ${
        m.isLive ? "border-red-500/60 bg-red-500/5" : "border-border/60 glass"
      }`}
    >
      <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider mb-2">
        <span className={m.isLive ? "text-red-400 flex items-center gap-1.5" : "text-muted-foreground"}>
          {m.isLive && <Circle className="size-2 fill-red-500 text-red-500 animate-pulse" />}
          {statusLabel}
        </span>
        {m.group && <span className="text-muted-foreground">{m.group}</span>}
      </div>
      <div className="space-y-1.5">
        <Team name={m.home} badge={m.homeBadge} score={m.homeScore} />
        <Team name={m.away} badge={m.awayBadge} score={m.awayScore} />
      </div>
      {m.venue && (
        <p className="text-[11px] text-muted-foreground mt-2 truncate">📍 {m.venue}</p>
      )}
      {score && !m.isLive && (
        <p className="sr-only">{score}</p>
      )}
    </div>
  );
}

function Team({ name, badge, score }: { name: string; badge?: string; score: string | null }) {
  return (
    <div className="flex items-center gap-2">
      {badge ? (
        <img src={badge} alt="" loading="lazy" className="size-5 rounded shrink-0" />
      ) : (
        <span className="size-5 rounded bg-muted shrink-0" />
      )}
      <span className="text-sm font-medium truncate flex-1">{name}</span>
      {score != null && <span className="text-sm font-bold tabular-nums">{score}</span>}
    </div>
  );
}

function TSportsFallbackCard() {
  return (
    <a
      href="https://www.tsports.com/live"
      target="_blank"
      rel="noopener noreferrer"
      className="group block rounded-xl overflow-hidden border border-dashed border-amber-500/40 hover:border-amber-500 transition-colors"
      style={{ background: "var(--gradient-card)" }}
    >
      <div className="aspect-video relative grid place-items-center p-3 text-center">
        <div className="flex flex-col items-center gap-1.5">
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-400 text-[10px] font-semibold uppercase tracking-wider">
            <AlertTriangle className="size-3" /> Unavailable here
          </div>
          <span className="text-sm font-bold">T Sports</span>
          <span className="text-[11px] text-muted-foreground leading-snug">
            Token-locked stream — not playable in-app. Open the official site.
          </span>
        </div>
      </div>
      <div className="p-3 flex items-center justify-between gap-2 border-t border-border/40">
        <span className="text-xs font-semibold truncate">Watch on tsports.com</span>
        <ExternalLink className="size-4 text-primary shrink-0 group-hover:translate-x-0.5 transition-transform" />
      </div>
    </a>
  );
}


