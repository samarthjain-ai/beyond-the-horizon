import { supabase } from "@/integrations/supabase/client";
import { queryOptions } from "@tanstack/react-query";

export const profileQuery = queryOptions({
  queryKey: ["profile"],
  queryFn: async () => {
    const { data, error } = await supabase.from("profile").select("*").limit(1).maybeSingle();
    if (error) throw error;
    return data;
  },
});

export const sectionsQuery = queryOptions({
  queryKey: ["site_sections"],
  queryFn: async () => {
    const { data, error } = await supabase.from("site_sections").select("*").order("sort_order");
    if (error) throw error;
    return data ?? [];
  },
});

export const socialsQuery = queryOptions({
  queryKey: ["socials"],
  queryFn: async () => {
    const { data, error } = await supabase.from("social_links").select("*").order("sort_order");
    if (error) throw error;
    return (data ?? []).filter(
      (social) => Boolean(social.url.trim()) && !isDemoSocialUrl(social.url),
    );
  },
});

export function isDemoSocialUrl(value: string) {
  try {
    const url = new URL(value);
    const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
    return (
      (hostname === "linkedin.com" && /^\/in\/demo\/?$/i.test(url.pathname)) ||
      (hostname === "github.com" && /^\/demo\/?$/i.test(url.pathname))
    );
  } catch {
    return false;
  }
}

export const projectsQuery = queryOptions({
  queryKey: ["projects"],
  queryFn: async () => {
    const { data, error } = await supabase.from("projects").select("*").order("sort_order");
    if (error) throw error;
    return data ?? [];
  },
});

export const homeCardsQuery = queryOptions({
  queryKey: ["home_cards"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("home_cards")
      .select("*")
      // B3: only fetch enabled cards — placeholder/seed cards must have enabled=false
      .eq("enabled", true)
      .order("sort_order", { ascending: true });
    if (error) throw error;
    return data ?? [];
  },
});

export const certificationsQuery = queryOptions({
  queryKey: ["certifications"],
  queryFn: async () => {
    const { data, error } = await supabase.from("certifications").select("*").order("sort_order");
    if (error) throw error;
    return data ?? [];
  },
});

export const participationsQuery = queryOptions({
  queryKey: ["participations"],
  queryFn: async () => {
    const { data, error } = await supabase.from("participations").select("*").order("sort_order");
    if (error) throw error;
    return data ?? [];
  },
});

export const educationQuery = queryOptions({
  queryKey: ["education"],
  queryFn: async () => {
    const { data, error } = await supabase.from("education").select("*").order("sort_order");
    if (error) throw error;
    return data ?? [];
  },
});

export const journeyQuery = queryOptions({
  queryKey: ["journey"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("journey_milestones")
      .select("*")
      .order("sort_order");
    if (error) throw error;
    return data ?? [];
  },
});

export const experiencesQuery = queryOptions({
  queryKey: ["experiences"],
  queryFn: async () => {
    const { data, error } = await supabase.from("experiences").select("*").order("sort_order");
    if (error) throw error;
    return data ?? [];
  },
});

export const galleryQuery = queryOptions({
  queryKey: ["gallery"],
  queryFn: async () => {
    const { data, error } = await supabase.from("gallery_items").select("*").order("sort_order");
    if (error) throw error;
    return data ?? [];
  },
});

export const techStackQuery = queryOptions({
  queryKey: ["tech_stack"],
  queryFn: async () => {
    const { data, error } = await supabase.from("tech_stack").select("*").order("sort_order");
    if (error) throw error;
    return data ?? [];
  },
});

export const statsQuery = queryOptions({
  queryKey: ["stats_manual"],
  queryFn: async () => {
    const { data, error } = await supabase.from("stats_manual").select("*").order("sort_order");
    if (error) throw error;
    return data ?? [];
  },
});

export const contactMessagesQuery = queryOptions({
  queryKey: ["contact_messages"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("contact_messages")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data ?? [];
  },
});

export const boardPiecesQuery = queryOptions({
  queryKey: ["board_pieces"],
  queryFn: async () => {
    const { data, error } = await supabase.from("board_pieces").select("*").order("sort_order");
    if (error) throw error;
    return data ?? [];
  },
});
