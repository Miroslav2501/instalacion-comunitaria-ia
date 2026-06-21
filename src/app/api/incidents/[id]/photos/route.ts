import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { canUploadIncidentPhoto } from "@/lib/incident-photo-permissions";
import { getIncidentImageFiles, uploadIncidentPhotos } from "@/lib/incident-photo-upload";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const { id } = await params;
  if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 403 });

  const incident = await prisma.incident.findUnique({
    where: { id },
    include: { provider: { select: { users: { select: { id: true } } } } }
  });

  if (!incident || (session.user.role === "ADMINISTRATOR" && incident.communityId !== session.user.communityId) || !canUploadIncidentPhoto(session.user.role, session.user.id, incident)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const formData = await request.formData();
  const files = getIncidentImageFiles(formData);
  if (files.length === 0) return NextResponse.json({ error: "No se recibieron imagenes." }, { status: 400 });

  try {
    const photos = await uploadIncidentPhotos({ incidentId: id, communityId: incident.communityId, files });
    await prisma.incidentHistory.create({
      data: {
        incidentId: id,
        userId: session.user.id,
        newStatus: incident.workflowStatus,
        comment: `${photos.length} foto(s) anadida(s)`
      }
    });
    return NextResponse.json({ photos });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "No se pudieron subir las fotos." }, { status: 500 });
  }
}
