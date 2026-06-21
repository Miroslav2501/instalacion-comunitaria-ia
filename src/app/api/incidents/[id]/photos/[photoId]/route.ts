import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { canDeleteIncidentPhoto } from "@/lib/incident-photo-permissions";
import { removeIncidentPhotoFromStorage } from "@/lib/incident-photo-upload";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string; photoId: string }> }) {
  const session = await auth();
  const { id, photoId } = await params;
  if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 403 });

  const photo = await prisma.incidentPhoto.findUnique({
    where: { id: photoId },
    include: { incident: { include: { provider: { select: { users: { select: { id: true } } } } } } }
  });

  if (!photo || photo.incidentId !== id || (session.user.role === "ADMINISTRATOR" && photo.incident.communityId !== session.user.communityId) || !canDeleteIncidentPhoto(session.user.role)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  await removeIncidentPhotoFromStorage(photo.storagePath);
  await prisma.incidentPhoto.delete({ where: { id: photoId } });
  return NextResponse.json({ ok: true });
}
