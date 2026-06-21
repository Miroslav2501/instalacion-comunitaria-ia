import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { canUploadIncidentPhoto } from "@/lib/incident-photo-permissions";
import { ensureIncidentPhotosBucket, getPublicIncidentPhotoUrl, getSupabaseAdmin, INCIDENT_PHOTOS_BUCKET } from "@/lib/supabase";

const allowedTypes = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"]
]);
const maxFileSize = 5 * 1024 * 1024;

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const { id } = await params;

  const incident = await prisma.incident.findUnique({
    where: { id },
    include: { community: true, provider: { include: { users: { select: { id: true } } } } }
  });

  if (!session?.user || !incident || !canUploadIncidentPhoto(session.user.role, session.user.id, incident)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const formData = await request.formData();
  const files = formData.getAll("files").filter((file): file is File => file instanceof File);

  if (files.length === 0) {
    return NextResponse.json({ error: "No se recibieron imagenes." }, { status: 400 });
  }

  await ensureIncidentPhotosBucket();
  const supabase = getSupabaseAdmin();
  const uploaded = [];

  for (const file of files) {
    const extension = allowedTypes.get(file.type);

    if (!extension) {
      return NextResponse.json({ error: `Formato no permitido: ${file.name}` }, { status: 400 });
    }

    if (file.size > maxFileSize) {
      return NextResponse.json({ error: `La imagen ${file.name} supera 5 MB.` }, { status: 400 });
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const path = `${incident.communityId}/${incident.id}/${Date.now()}-${randomUUID()}.${extension}`;
    const { error } = await supabase.storage.from(INCIDENT_PHOTOS_BUCKET).upload(path, bytes, {
      contentType: file.type,
      upsert: false
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const publicUrl = getPublicIncidentPhotoUrl(path);
    const photo = await prisma.incidentPhoto.create({
      data: {
        incidentId: incident.id,
        url: publicUrl,
        storagePath: path,
        altText: file.name
      }
    });
    uploaded.push(photo);
  }

  await prisma.incidentHistory.create({
    data: {
      incidentId: incident.id,
      userId: session.user.id,
      newStatus: incident.workflowStatus,
      comment: `${uploaded.length} foto(s) anadida(s)`
    }
  });

  return NextResponse.json({ photos: uploaded });
}