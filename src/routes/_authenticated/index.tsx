import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { fetchCategories, fetchChannels, fetchHistory, type Channel } from "@/lib/queries";
import { ChannelCard } from "@/components/ChannelCard";
import { useAuth } from "@/hooks/use-auth";
import { Play, Tv } from "lucide-react";

export const Route = createFileRoute("/_authenticated/")({
  head: () => ({
    meta: [
      { title: "Dekhoo — Watch Live TV" },
      { name: "description", content: "Featured live channels, trending sports and what's on right now." },
    ],
  }),
  component: HomePage,
});

function Row({
  title,
  channels,
  moreTo,
  limit = 6,
}: {
  title: string;
  channels: Channel[];
  moreTo?: { to: string; params?: Record<string, string> };
  limit?: number;
}) {
  if (!channels.length) return null;
  const showMore = moreTo && channels.length > limit;
  return (
    <section className="mb-10">
      <div className="flex items-end justify-between mb-3">
        <h2 className="text-lg md:text-xl font-bold">{title}</h2>
        {showMore && (
          <Link
            to={moreTo!.to as any}
            params={moreTo!.params as any}
            className="text-xs md:text-sm font-medium text-primary hover:underline"
          >
            View all ({channels.length}) →
          </Link>
        )}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 md:gap-4">
        {channels.slice(0, limit).map((c) => (
          <ChannelCard key={c.id} channel={c} />
        ))}
      </div>
    </section>
  );
}

function HomePage() {
  const { user } = useAuth();
  const channelsQ = useQuery({ queryKey: ["channels"], queryFn: fetchChannels });
  const categoriesQ = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const historyQ = useQuery({
    queryKey: ["history", user?.id],
    queryFn: () => fetchHistory(user!.id, 10),
    enabled: !!user,
  });

  const channels = channelsQ.data ?? [];
  const categories = categoriesQ.data ?? [];
  const featured = channels.filter((c) => c.is_featured);
  const hero = featured[0] ?? channels[0];
  const continueWatching = Array.from(
    new Map(
      ((historyQ.data ?? []).map((h: any) => h.channels).filter(Boolean) as Channel[]).map((c) => [c.id, c]),
    ).values(),
  );

  return (
    <div>
      {/* Hero */}
      <div
        className="relative rounded-2xl overflow-hidden mb-10 p-6 md:p-12 min-h-[260px] md:min-h-[360px] flex flex-col justify-end"
        style={{ background: "var(--gradient-card)", boxShadow: "var(--shadow-card)" }}
      >
        <div className="absolute inset-0 opacity-20" style={{ background: "var(--gradient-primary)" }} />
        <div className="relative">
          <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md glass text-[11px] font-semibold uppercase tracking-wider mb-3">
            <span className="live-dot" /> Live now
          </span>
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight mb-2 max-w-2xl">
            {hero?.name ?? "Stream the world, live."}
          </h1>
          <p className="text-muted-foreground max-w-xl mb-5 text-sm md:text-base">
            {hero?.description ?? "Sports, news, movies and entertainment from every corner of the globe."}
          </p>
          {hero && (
            <Link
              to="/watch/$channelId" params={{ channelId: hero.id }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-semibold text-primary-foreground"
              style={{ background: "var(--gradient-primary)", boxShadow: "var(--shadow-glow)" }}
            >
              <Play className="size-4 fill-current" /> Watch now
            </Link>
          )}
        </div>
      </div>

      {channelsQ.isLoading ? (
        <SkeletonRows />
      ) : channels.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <Row title="Continue Watching" channels={continueWatching} />
          <Row title="Featured" channels={featured} />
          {categories.map((cat) => {
            const list = channels.filter((c) => c.category_id === cat.id);
            return (
              <Row
                key={cat.id}
                title={cat.name}
                channels={list}
                moreTo={{ to: "/category/$slug", params: { slug: cat.slug } }}
              />
            );
          })}
        </>
      )}
    </div>
  );
}

function SkeletonRows() {
  return (
    <div className="space-y-10">
      {[0, 1, 2].map((i) => (
        <div key={i}>
          <div className="h-5 w-40 bg-muted rounded animate-pulse mb-3" />
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {Array.from({ length: 5 }).map((_, j) => (
              <div key={j} className="aspect-video bg-muted rounded-xl animate-pulse" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="text-center py-16 glass rounded-2xl">
      <Tv className="size-12 mx-auto text-muted-foreground mb-4" />
      <h3 className="text-xl font-bold mb-2">No channels yet</h3>
      <p className="text-muted-foreground mb-4">An admin can add channels from the Admin panel.</p>
    </div>
  );
}
