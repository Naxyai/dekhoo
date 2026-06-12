import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ArrowLeft, Search as SearchIcon } from "lucide-react";
import { fetchCategories, fetchChannels } from "@/lib/queries";
import { ChannelCard } from "@/components/ChannelCard";

export const Route = createFileRoute("/_authenticated/category/$slug")({
  component: CategoryPage,
});

const PAGE = 24;

function CategoryPage() {
  const { slug } = useParams({ from: "/_authenticated/category/$slug" });
  const [visible, setVisible] = useState(PAGE);
  const [q, setQ] = useState("");

  const catsQ = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const chQ = useQuery({ queryKey: ["channels"], queryFn: fetchChannels });

  const category = catsQ.data?.find((c) => c.slug === slug);
  const channels = useMemo(() => {
    const list = (chQ.data ?? []).filter((c) => c.category_id === category?.id);
    const needle = q.trim().toLowerCase();
    return needle ? list.filter((c) => c.name.toLowerCase().includes(needle)) : list;
  }, [chQ.data, category?.id, q]);

  const shown = channels.slice(0, visible);
  const hasMore = visible < channels.length;

  return (
    <div>
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4">
        <ArrowLeft className="size-4" /> Home
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
            {category?.name ?? "Category"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {channels.length} channel{channels.length === 1 ? "" : "s"}
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => { setQ(e.target.value); setVisible(PAGE); }}
            placeholder={`Search ${category?.name ?? ""}…`}
            className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-input/40 border border-border focus:outline-none focus:ring-2 focus:ring-ring text-sm"
          />
        </div>
      </div>

      {chQ.isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {Array.from({ length: 10 }).map((_, j) => (
            <div key={j} className="aspect-video bg-muted rounded-xl animate-pulse" />
          ))}
        </div>
      ) : channels.length === 0 ? (
        <div className="glass rounded-2xl py-16 text-center text-muted-foreground">
          No channels in this category yet.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 md:gap-4">
            {shown.map((c) => <ChannelCard key={c.id} channel={c} />)}
          </div>
          {hasMore && (
            <div className="flex justify-center mt-8">
              <button
                onClick={() => setVisible((v) => v + PAGE)}
                className="px-5 py-2.5 rounded-lg font-semibold text-primary-foreground"
                style={{ background: "var(--gradient-primary)", boxShadow: "var(--shadow-glow)" }}
              >
                Load more ({channels.length - visible} left)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
