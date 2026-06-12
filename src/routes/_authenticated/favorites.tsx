import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchChannels, fetchFavorites } from "@/lib/queries";
import { ChannelCard } from "@/components/ChannelCard";
import { useAuth } from "@/hooks/use-auth";
import { Heart } from "lucide-react";

export const Route = createFileRoute("/_authenticated/favorites")({
  head: () => ({ meta: [{ title: "Favorites — Dekhoo" }, { name: "description", content: "Your saved channels." }] }),
  component: FavoritesPage,
});

function FavoritesPage() {
  const { user } = useAuth();
  const channelsQ = useQuery({ queryKey: ["channels"], queryFn: fetchChannels });
  const favQ = useQuery({
    queryKey: ["favorites", user?.id],
    queryFn: () => fetchFavorites(user!.id),
    enabled: !!user,
  });

  const favIds = new Set(favQ.data ?? []);
  const favChannels = (channelsQ.data ?? []).filter((c) => favIds.has(c.id));

  return (
    <div>
      <h1 className="text-2xl md:text-3xl font-bold mb-6 flex items-center gap-2">
        <Heart className="size-6 text-primary fill-primary" /> Favorites
      </h1>
      {favChannels.length === 0 ? (
        <div className="text-center py-16 glass rounded-2xl">
          <Heart className="size-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">No favorites yet. Tap the heart on any channel to save it.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {favChannels.map((c) => <ChannelCard key={c.id} channel={c} />)}
        </div>
      )}
    </div>
  );
}
