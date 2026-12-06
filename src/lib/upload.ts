import { supabase } from "@/integrations/supabase/client";

/**
 * Uploads a public portfolio asset and returns its stable public URL.
 */
export async function uploadMedia(file: File, folder = "uploads"): Promise<string> {
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 60);
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safe || "upload"}`;

  const { error } = await supabase.storage.from("portfolio-media").upload(path, file, {
    cacheControl: "31536000",
    upsert: false,
    contentType: file.type || undefined,
  });
  if (error) throw error;

  const { data } = supabase.storage.from("portfolio-media").getPublicUrl(path);
  return data.publicUrl;
}
