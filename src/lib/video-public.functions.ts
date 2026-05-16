import { createServerFn } from "@tanstack/react-start";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export type PublicVideo = {
  id: string;
  title: string;
  preacher: string;
  description: string | null;
  category: string | null;
  cover_url: string | null;
  youtube_id: string;
  youtube_kind: "video" | "short" | "playlist";
  duration_minutes: number | null;
  channel: {
    slug: string;
    name: string;
    icon: string;
    accent_color: string | null;
  } | null;
};

export const getPublicVideo = createServerFn({ method: "GET" })
  .inputValidator((data: { id: string }) => {
    if (!data?.id || typeof data.id !== "string" || data.id.length < 8) {
      throw new Error("Invalid id");
    }
    return { id: data.id };
  })
  .handler(async ({ data }): Promise<PublicVideo | null> => {
    const { data: row } = await supabaseAdmin
      .from("sermons" as any)
      .select(
        "id,title,preacher,description,category,cover_url,youtube_id,youtube_kind,duration_minutes,channel_id,status",
      )
      .eq("id", data.id)
      .maybeSingle();
    const r = row as any;
    if (!r || r.status !== "published") return null;

    let channel: PublicVideo["channel"] = null;
    if (r.channel_id) {
      const { data: ch } = await supabaseAdmin
        .from("video_channels" as any)
        .select("slug,name,icon,accent_color")
        .eq("id", r.channel_id)
        .maybeSingle();
      const c = ch as any;
      if (c) channel = { slug: c.slug, name: c.name, icon: c.icon, accent_color: c.accent_color ?? null };
    }

    return {
      id: r.id,
      title: r.title,
      preacher: r.preacher,
      description: r.description ?? null,
      category: r.category ?? null,
      cover_url: r.cover_url ?? null,
      youtube_id: r.youtube_id,
      youtube_kind: r.youtube_kind,
      duration_minutes: r.duration_minutes ?? null,
      channel,
    };
  });
