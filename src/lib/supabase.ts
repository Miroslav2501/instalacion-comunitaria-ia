import { createClient } from "@supabase/supabase-js";

export const INCIDENT_PHOTOS_BUCKET = "incident-photos";

export function getSupabaseAdmin() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("Supabase Storage is not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
}

export async function ensureIncidentPhotosBucket() {
  const supabase = getSupabaseAdmin();
  const { data: bucket } = await supabase.storage.getBucket(INCIDENT_PHOTOS_BUCKET);

  if (bucket) {
    return;
  }

  const { error } = await supabase.storage.createBucket(INCIDENT_PHOTOS_BUCKET, {
    public: true,
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
    fileSizeLimit: 5 * 1024 * 1024
  });

  if (error && !error.message.toLowerCase().includes("already exists")) {
    throw error;
  }
}

export function getPublicIncidentPhotoUrl(path: string) {
  const supabase = getSupabaseAdmin();
  return supabase.storage.from(INCIDENT_PHOTOS_BUCKET).getPublicUrl(path).data.publicUrl;
}