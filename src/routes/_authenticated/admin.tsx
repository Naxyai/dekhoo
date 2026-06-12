import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { checkIsAdmin, fetchCategories, fetchChannels } from "@/lib/queries";
import { toast } from "sonner";
import { Shield, Trash2, Plus, Loader2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    const isAdmin = await checkIsAdmin(data.user.id);
    if (!isAdmin) throw redirect({ to: "/" });
  },
  head: () => ({ meta: [{ title: "Admin — Dekhoo" }] }),
  component: AdminPage,
});

function AdminPage() {
  const qc = useQueryClient();
  const channelsQ = useQuery({ queryKey: ["channels"], queryFn: fetchChannels });
  const categoriesQ = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const [form, setForm] = useState({
    name: "", stream_url: "", backup_stream_urls: "", logo_url: "", description: "",
    country: "", language: "", category_id: "", is_featured: false,
  });
  const [busy, setBusy] = useState(false);

  async function addChannel(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const backups = form.backup_stream_urls
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const { backup_stream_urls: _omit, ...rest } = form;
    const payload = { ...rest, category_id: form.category_id || null, backup_stream_urls: backups };
    const { error } = await supabase.from("channels").insert(payload);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Channel added");
    setForm({ name: "", stream_url: "", backup_stream_urls: "", logo_url: "", description: "", country: "", language: "", category_id: "", is_featured: false });
    qc.invalidateQueries({ queryKey: ["channels"] });
  }

  async function deleteChannel(id: string) {
    if (!confirm("Delete this channel?")) return;
    const { error } = await supabase.from("channels").delete().eq("id", id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["channels"] });
  }

  const input = "w-full px-3 py-2 rounded-lg bg-input/40 border border-border focus:outline-none focus:ring-2 focus:ring-ring text-sm";

  return (
    <div>
      <h1 className="text-2xl md:text-3xl font-bold mb-6 flex items-center gap-2">
        <Shield className="size-6 text-accent" /> Admin
      </h1>

      <section className="glass rounded-2xl p-5 mb-8">
        <h2 className="font-semibold mb-4 flex items-center gap-2"><Plus className="size-4" /> Add channel</h2>
        <form onSubmit={addChannel} className="grid md:grid-cols-2 gap-3">
          <input className={input} required placeholder="Channel name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <select className={input} value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
            <option value="">Select category</option>
            {(categoriesQ.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input className={`${input} md:col-span-2`} required placeholder="Primary HLS stream URL (.m3u8)" value={form.stream_url} onChange={(e) => setForm({ ...form, stream_url: e.target.value })} />
          <textarea className={`${input} md:col-span-2`} rows={2} placeholder="Backup stream URLs (one per line or comma-separated) — used for automatic failover" value={form.backup_stream_urls} onChange={(e) => setForm({ ...form, backup_stream_urls: e.target.value })} />
          <input className={input} placeholder="Logo URL" value={form.logo_url} onChange={(e) => setForm({ ...form, logo_url: e.target.value })} />
          <input className={input} placeholder="Country (e.g. US, BD)" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
          <input className={input} placeholder="Language" value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} />
            Featured on home
          </label>
          <textarea className={`${input} md:col-span-2`} rows={2} placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <button disabled={busy} className="md:col-span-2 py-2.5 rounded-lg font-semibold text-primary-foreground flex items-center justify-center gap-2" style={{ background: "var(--gradient-primary)" }}>
            {busy && <Loader2 className="size-4 animate-spin" />} Add channel
          </button>
        </form>
      </section>

      <section>
        <h2 className="font-semibold mb-3">Channels ({channelsQ.data?.length ?? 0})</h2>
        <div className="glass rounded-2xl divide-y divide-border/40">
          {(channelsQ.data ?? []).map((c) => (
            <div key={c.id} className="flex items-center gap-3 p-3">
              <div className="size-10 rounded-md bg-surface-elevated grid place-items-center overflow-hidden shrink-0">
                {c.logo_url ? <img src={c.logo_url} alt="" className="max-w-full max-h-full" /> : <span className="text-xs">{c.name[0]}</span>}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{c.name}</div>
                <div className="text-xs text-muted-foreground truncate">{c.stream_url}</div>
              </div>
              {c.is_featured && <span className="text-xs px-2 py-0.5 rounded bg-accent/20 text-accent">Featured</span>}
              <button onClick={() => deleteChannel(c.id)} className="p-2 text-muted-foreground hover:text-destructive">
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
          {(channelsQ.data ?? []).length === 0 && <p className="p-6 text-center text-muted-foreground text-sm">No channels yet.</p>}
        </div>
      </section>

      <p className="mt-6 text-xs text-muted-foreground">
        Tip: to make yourself admin, ask the project owner to insert a row in <code className="px-1 bg-muted rounded">user_roles</code> with your user id and role <code className="px-1 bg-muted rounded">admin</code>.
      </p>
    </div>
  );
}
