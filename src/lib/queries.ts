import { supabase } from "@/integrations/supabase/client";

export type Category = {
  id: string;
  slug: string;
  name: string;
  icon: string | null;
  sort_order: number;
};

export type Channel = {
  id: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  stream_url: string;
  backup_stream_urls: string[];
  country: string | null;
  language: string | null;
  category_id: string | null;
  is_featured: boolean;
  is_live: boolean;
};

export async function fetchCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("sort_order");
  if (error) throw error;
  return data as Category[];
}

export async function fetchChannels(): Promise<Channel[]> {
  const { data, error } = await supabase
    .from("channels")
    .select("*")
    .order("is_featured", { ascending: false })
    .order("name");
  if (error) throw error;
  return data as Channel[];
}

export async function fetchChannel(id: string): Promise<Channel | null> {
  const { data, error } = await supabase.from("channels").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data as Channel | null;
}

export async function fetchFavorites(userId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from("favorites")
    .select("channel_id")
    .eq("user_id", userId);
  if (error) throw error;
  return (data ?? []).map((r: any) => r.channel_id);
}

export async function toggleFavorite(userId: string, channelId: string, isFav: boolean) {
  if (isFav) {
    await supabase.from("favorites").delete().eq("user_id", userId).eq("channel_id", channelId);
  } else {
    await supabase.from("favorites").insert({ user_id: userId, channel_id: channelId });
  }
}

export async function fetchHistory(userId: string, limit = 20) {
  const { data, error } = await supabase
    .from("watch_history")
    .select("channel_id, watched_at, channels(*)")
    .eq("user_id", userId)
    .order("watched_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}

export async function recordWatch(userId: string, channelId: string) {
  await supabase.from("watch_history").insert({ user_id: userId, channel_id: channelId });
}

export async function checkIsAdmin(userId: string): Promise<boolean> {
  const { data } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  return !!data;
}
