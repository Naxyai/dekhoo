import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { fetchCategories } from "@/lib/queries";
import { toast } from "sonner";
import { Loader2, Upload, User as UserIcon, LogOut } from "lucide-react";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "Your profile — Dekhoo" },
      { name: "description", content: "Manage your Dekhoo profile, avatar, preferred language and favorite channel categories." },
    ],
  }),
  component: ProfilePage,
});

type Profile = {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  country: string | null;
  preferred_language: string | null;
  favorite_categories: string[];
};

const COUNTRIES = ["BD", "IN", "PK", "US", "UK", "DE", "FR", "ES", "BR", "AR", "QA", "SA", "AE", "MA", "JP", "KR", "AU"];
const LANGUAGES = ["English", "Bengali", "Hindi", "Urdu", "Arabic", "Spanish", "French", "Portuguese", "German", "Japanese", "Korean"];

function ProfilePage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [country, setCountry] = useState("");
  const [language, setLanguage] = useState("");
  const [favs, setFavs] = useState<string[]>([]);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarPath, setAvatarPath] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [changingPwd, setChangingPwd] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const catsQ = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, display_name, avatar_url, country, preferred_language, favorite_categories")
        .eq("id", user.id)
        .maybeSingle();
      if (error) {
        toast.error(error.message);
      } else if (data) {
        const p = data as Profile;
        setProfile(p);
        setDisplayName(p.display_name ?? "");
        setCountry(p.country ?? "");
        setLanguage(p.preferred_language ?? "");
        setFavs(p.favorite_categories ?? []);
        setAvatarPath(p.avatar_url);
        if (p.avatar_url) {
          const { data: signed } = await supabase.storage
            .from("avatars")
            .createSignedUrl(p.avatar_url, 60 * 60 * 24 * 7);
          if (signed?.signedUrl) setAvatarUrl(signed.signedUrl);
        }
      }
      setLoading(false);
    })();
  }, [user]);

  async function handleSave() {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        display_name: displayName || null,
        country: country || null,
        preferred_language: language || null,
        favorite_categories: favs,
      })
      .eq("id", user.id);
    setSaving(false);
    if (error) toast.error(error.message);
    else toast.success("Profile updated");
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image must be under 2 MB");
      return;
    }
    setUploading(true);
    const ext = (file.name.split(".").pop() ?? "png").toLowerCase();
    const path = `${user.id}/avatar-${Date.now()}.${ext}`;
    const { error } = await supabase.storage
      .from("avatars")
      .upload(path, file, { upsert: true, contentType: file.type });
    if (error) {
      toast.error(error.message);
      setUploading(false);
      return;
    }
    // delete previous
    if (avatarPath) {
      await supabase.storage.from("avatars").remove([avatarPath]);
    }
    await supabase.from("profiles").update({ avatar_url: path }).eq("id", user.id);
    const { data: signed } = await supabase.storage
      .from("avatars")
      .createSignedUrl(path, 60 * 60 * 24 * 7);
    setAvatarPath(path);
    setAvatarUrl(signed?.signedUrl ?? null);
    setUploading(false);
    toast.success("Avatar updated");
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    setChangingPwd(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setChangingPwd(false);
    if (error) toast.error(error.message);
    else {
      toast.success("Password updated");
      setNewPassword("");
    }
  }

  function toggleFav(slug: string) {
    setFavs((prev) => (prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]));
  }

  if (loading) {
    return (
      <div className="grid place-items-center py-20">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Your profile</h1>
        <p className="text-muted-foreground mt-1 text-sm">{user?.email}</p>
      </header>

      {/* Avatar */}
      <section className="glass rounded-2xl p-6 flex items-center gap-5">
        <div className="size-20 rounded-full overflow-hidden bg-surface-elevated grid place-items-center shrink-0">
          {avatarUrl ? (
            <img src={avatarUrl} alt="Avatar" className="size-full object-cover" />
          ) : (
            <UserIcon className="size-8 text-muted-foreground" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="font-semibold">Profile photo</h2>
          <p className="text-xs text-muted-foreground mb-2">PNG or JPG, max 2 MB</p>
          <input ref={fileRef} type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50"
          >
            {uploading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
            Upload new
          </button>
        </div>
      </section>

      {/* Details */}
      <section className="glass rounded-2xl p-6 space-y-4">
        <h2 className="font-semibold text-lg">Details</h2>
        <Field label="Display name">
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Your name"
            className="w-full px-3 py-2.5 rounded-lg bg-input/40 border border-border focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </Field>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Country">
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-input/40 border border-border focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">— Select —</option>
              {COUNTRIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Preferred language">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-input/40 border border-border focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">— Select —</option>
              {LANGUAGES.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Favorite categories">
          <div className="flex flex-wrap gap-2">
            {(catsQ.data ?? []).map((c) => {
              const active = favs.includes(c.slug);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleFav(c.slug)}
                  className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground border-primary"
                      : "border-border hover:bg-muted text-muted-foreground"
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        </Field>
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-4 py-2.5 rounded-lg font-semibold text-primary-foreground flex items-center gap-2 disabled:opacity-50"
          style={{ background: "var(--gradient-primary)", boxShadow: "var(--shadow-glow)" }}
        >
          {saving && <Loader2 className="size-4 animate-spin" />}
          Save changes
        </button>
      </section>

      {/* Password */}
      <section className="glass rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="font-semibold text-lg">Change password</h2>
          <p className="text-xs text-muted-foreground">Use at least 6 characters</p>
        </div>
        <form onSubmit={handlePasswordChange} className="flex flex-col sm:flex-row gap-3">
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password"
            minLength={6}
            className="flex-1 px-3 py-2.5 rounded-lg bg-input/40 border border-border focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <button
            type="submit"
            disabled={changingPwd || !newPassword}
            className="px-4 py-2.5 rounded-lg font-semibold bg-primary text-primary-foreground disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {changingPwd && <Loader2 className="size-4 animate-spin" />}
            Update
          </button>
        </form>
      </section>

      <section className="flex items-center justify-between glass rounded-2xl p-4">
        <Link to="/favorites" className="text-sm text-primary font-medium">
          View your favorites →
        </Link>
        <button
          onClick={async () => {
            await supabase.auth.signOut();
            window.location.href = "/auth";
          }}
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        >
          <LogOut className="size-4" /> Sign out
        </button>
      </section>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1.5">
        {label}
      </span>
      {children}
    </label>
  );
}
