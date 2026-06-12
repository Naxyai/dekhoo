import { createFileRoute, useParams, Link, useRouter } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { fetchChannel, fetchChannels, fetchFavorites, recordWatch, toggleFavorite } from "@/lib/queries";
import { HlsPlayer } from "@/components/HlsPlayer";
import { ChannelCard } from "@/components/ChannelCard";
import { useAuth } from "@/hooks/use-auth";
import { Heart, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/watch/$channelId")({
  component: WatchPage,
});

function WatchPage() {
  const { channelId } = useParams({ from: "/_authenticated/watch/$channelId" });
  const { user } = useAuth();
  const qc = useQueryClient();

  const channelQ = useQuery({ queryKey: ["channel", channelId], queryFn: () => fetchChannel(channelId) });
  const channelsQ = useQuery({ queryKey: ["channels"], queryFn: fetchChannels });
  const favQ = useQuery({
    queryKey: ["favorites", user?.id],
    queryFn: () => fetchFavorites(user!.id),
    enabled: !!user,
  });

  useEffect(() => {
    if (user && channelId) recordWatch(user.id, channelId).catch(() => {});
  }, [user, channelId]);

  const channel = channelQ.data;
  const favorites = favQ.data ?? [];
  const isFav = favorites.includes(channelId);
  const related = (channelsQ.data ?? []).filter(
    (c) => c.id !== channelId && c.category_id === channel?.category_id,
  ).slice(0, 8);

  async function onToggleFav() {
    if (!user || !channel) return;
    await toggleFavorite(user.id, channel.id, isFav);
    qc.invalidateQueries({ queryKey: ["favorites", user.id] });
    toast.success(isFav ? "Removed from favorites" : "Added to favorites");
  }

  if (channelQ.isLoading) return <div className="aspect-video bg-muted rounded-xl animate-pulse" />;
  if (!channel) return <div className="text-center py-16">Channel not found. <Link to="/" className="text-primary">Go home</Link></div>;

  return (
    <div>
      <BackButton />


      <HlsPlayer src={channel.stream_url} backupSrcs={channel.backup_stream_urls ?? []} poster={channel.logo_url ?? undefined} />

      <div className="flex items-start justify-between gap-4 mt-5">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md glass text-[10px] font-semibold uppercase tracking-wider">
              <span className="live-dot" /> Live
            </span>
            {channel.country && <span className="text-xs text-muted-foreground">{channel.country}</span>}
          </div>
          <h1 className="text-2xl md:text-3xl font-bold">{channel.name}</h1>
          {channel.description && <p className="text-muted-foreground mt-2">{channel.description}</p>}
        </div>
        <button
          onClick={onToggleFav}
          className="shrink-0 size-11 grid place-items-center rounded-full glass hover:bg-muted transition"
          aria-label={isFav ? "Remove favorite" : "Add favorite"}
        >
          <Heart className={`size-5 ${isFav ? "fill-primary text-primary" : ""}`} />
        </button>
      </div>

      {related.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-bold mb-3">Related channels</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {related.map((c) => <ChannelCard key={c.id} channel={c} />)}
          </div>
        </section>
      )}
    </div>
  );
}

function BackButton() {
  const router = useRouter();
  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.history.back();
    } else {
      router.navigate({ to: "/" });
    }
  };
  return (
    <button
      onClick={goBack}
      className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4"
    >
      <ArrowLeft className="size-4" /> Back
    </button>
  );
}
