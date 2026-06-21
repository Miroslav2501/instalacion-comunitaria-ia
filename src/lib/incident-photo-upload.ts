import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { ensureIncidentPhotosBucket, getPublicIncidentPhotoUrl, getSupabaseAdmin, INCIDENT_PHOTOS_BUCKET } from "@/lib/supabase";

const allowedTypes = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"]
]);
const maxFileSize = 5 * 1024 * 1024;

export function getIncidentImageFiles(formData: FormData) {
  return [...formData.getAll("photos"), ...formData.getAll("files")].filter((file): file is File => file instanceof File && file.size > 0);
}

export async function uploadIncidentPhotos(input: {
  incidentId: string;
  communityId: string;
  files: File[];
}) {
  if (input.files.length === 0) return [];

  await ensureIncidentPhotosBucket();
  const supabase = getSupabaseAdmin();
  const uploaded = [];

  for (const file of input.files) {
    const extension = allowedTypes.get(file.type);
    if (!extension) throw new Error(`Formato no permitido: ${file.name}`);
    if (file.size > maxFileSize) throw new Error(`La imagen ${file.name} supera 5 MB.`);

    const bytes = Buffer.from(await file.arrayBuffer());
    const path = `${input.communityId}/${input.incidentId}/${Date.now()}-${randomUUID()}.${extension}`;
    const { error } = await supabase.storage.from(INCIDENT_PHOTOS_BUCKET).upload(path, bytes, {
      contentType: file.type,
      upsert: false
    });

    if (error) throw new Error(error.message);

    uploaded.push(await prisma.incidentPhoto.create({
      data: {
        incidentId: input.incidentId,
        url: getPublicIncidentPhotoUrl(path),
        storagePath: path,
        altText: file.name
      }
    }));
  }

  return uploaded;
}

export async function removeIncidentPhotoFromStorage(storagePath: string | null) {
  if (!storagePath) return;
  const supabase = getSupabaseAdmin();
  await supabase.storage.from(INCIDENT_PHOTOS_BUCKET).remove([storagePath]);
}
