import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchCategories, fetchChannels } from "@/lib/queries";
import { ChannelCard } from "@/components/ChannelCard";
import { Trophy } from "lucide-react";

export const Route = createFileRoute("/_authenticated/sports")({
  head: () => ({ meta: [{ title: "Sports Hub — Dekhoo" }, { name: "description", content: "Live football, cricket, tennis, basketball, F1 and more sports channels." }] }),
  component: SportsPage,
});

const SUB = ["Football", "Cricket", "Tennis", "Basketball", "UFC", "Formula 1", "Boxing"];

function SportsPage() {
  const channelsQ = useQuery({ queryKey: ["channels"], queryFn: fetchChannels });
  const categoriesQ = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const sportsCat = (categoriesQ.data ?? []).find((c) => c.slug === "sports");
  const sportsChannels = sportsCat ? (channelsQ.data ?? []).filter((c) => c.category_id === sportsCat.id) : [];

  return (
    <div>
      <div className="rounded-2xl p-6 md:p-10 mb-8 relative overflow-hidden" style={{ background: "var(--gradient-card)" }}>
        <div className="absolute inset-0 opacity-30" style={{ background: "var(--gradient-primary)" }} />
        <div className="relative">
          <div className="flex items-center gap-2 mb-3"><Trophy className="size-5 text-primary" /> <span className="text-sm uppercase tracking-wider font-semibold">Sports Hub</span></div>
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight">Every game. Every league. Live.</h1>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-3 mb-6">
        {SUB.map((s) => (
          <span key={s} className="px-3 py-1.5 rounded-full text-sm font-medium glass text-muted-foreground whitespace-nowrap">{s}</span>
        ))}
      </div>

      {sportsChannels.length === 0 ? (
        <p className="text-muted-foreground text-center py-16 glass rounded-2xl">No sports channels yet — add some from Admin.</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {sportsChannels.map((c) => <ChannelCard key={c.id} channel={c} />)}
        </div>
      )}
    </div>
  );
}
