import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import { fetchCategories, fetchChannels } from "@/lib/queries";
import { ChannelCard } from "@/components/ChannelCard";
import { Search as SearchIcon } from "lucide-react";

export const Route = createFileRoute("/_authenticated/search")({
  head: () => ({ meta: [{ title: "Search — Dekhoo" }, { name: "description", content: "Search live TV channels by name, country, or category." }] }),
  component: SearchPage,
});

function SearchPage() {
  const [q, setQ] = useState("");
  const [catId, setCatId] = useState<string | null>(null);
  const channelsQ = useQuery({ queryKey: ["channels"], queryFn: fetchChannels });
  const categoriesQ = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (channelsQ.data ?? []).filter((c) => {
      if (catId && c.category_id !== catId) return false;
      if (!term) return true;
      return (
        c.name.toLowerCase().includes(term) ||
        c.country?.toLowerCase().includes(term) ||
        c.description?.toLowerCase().includes(term)
      );
    });
  }, [q, catId, channelsQ.data]);

  return (
    <div>
      <h1 className="text-2xl md:text-3xl font-bold mb-5">Discover</h1>
      <div className="relative mb-4">
        <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <input
          autoFocus value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="Search channels, countries…"
          className="w-full pl-10 pr-3 py-3 rounded-lg bg-surface border border-border focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>
      <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-3 mb-5">
        <button
          onClick={() => setCatId(null)}
          className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap ${!catId ? "bg-primary text-primary-foreground" : "glass text-muted-foreground"}`}
        >All</button>
        {(categoriesQ.data ?? []).map((c) => (
          <button key={c.id} onClick={() => setCatId(c.id)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap ${catId === c.id ? "bg-primary text-primary-foreground" : "glass text-muted-foreground"}`}
          >{c.name}</button>
        ))}
      </div>

      {results.length === 0 ? (
        <p className="text-muted-foreground text-center py-12">No channels match.</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {results.map((c) => <ChannelCard key={c.id} channel={c} />)}
        </div>
      )}
    </div>
  );
}
