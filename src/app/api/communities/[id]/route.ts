import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { canDeleteCommunity, canEditCommunity, canReadCommunity } from "@/lib/community-access";
import { validateCommunityPayload, type CommunityPayload } from "@/lib/community-validation";

function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const { id } = await params;

  if (!session?.user || !canReadCommunity(session.user, id)) {
    return jsonError("No autorizado", 403);
  }

  const community = await prisma.community.findUnique({
    where: { id },
    include: {
      _count: {
        select: {
          users: { where: { role: "OWNER" } },
          incidents: true,
          documents: true,
          reservations: true
        }
      }
    }
  });

  if (!community) {
    return jsonError("Comunidad no encontrada", 404);
  }

  return NextResponse.json(community);
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const { id } = await params;

  if (!session?.user || !canEditCommunity(session.user.role) || !canReadCommunity(session.user, id)) {
    return jsonError("No autorizado", 403);
  }

  const payload = (await request.json()) as CommunityPayload;
  validateCommunityPayload(payload);

  const community = await prisma.community.update({
    where: { id },
    data: {
      ...payload,
      province: "Las Palmas",
      country: "Espana"
    }
  });

  return NextResponse.json(community);
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const { id } = await params;

  if (!session?.user || !canDeleteCommunity(session.user.role)) {
    return jsonError("No autorizado", 403);
  }

  const blockers = await prisma.community.findUnique({
    where: { id },
    select: {
      _count: {
        select: {
          users: { where: { role: "OWNER" } },
          incidents: true
        }
      }
    }
  });

  if (!blockers) {
    return jsonError("Comunidad no encontrada", 404);
  }

  if (blockers._count.users > 0 || blockers._count.incidents > 0) {
    return jsonError("No se puede eliminar una comunidad con propietarios o incidencias asociadas.", 409);
  }

  await prisma.community.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}