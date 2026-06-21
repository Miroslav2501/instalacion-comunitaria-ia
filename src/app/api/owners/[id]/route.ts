import { NextRequest, NextResponse } from "next/server";
import { IncidentStatus, ReservationStatus } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { canDeleteOwner, canEditOwner, canReadOwner } from "@/lib/owner-access";
import { ownerTypeToUserRole, validateOwnerPayload, type OwnerPayload } from "@/lib/owner-validation";

function jsonError(message: string, status = 400) { return NextResponse.json({ error: message }, { status }); }

async function upsertUnit(payload: OwnerPayload) {
  return prisma.propertyUnit.upsert({
    where: { communityId_label: { communityId: payload.communityId, label: payload.propertyUnitLabel } },
    update: { portal: payload.portal || null, floor: payload.unitFloor || null, door: payload.unitDoor || null },
    create: { communityId: payload.communityId, label: payload.propertyUnitLabel, portal: payload.portal || null, floor: payload.unitFloor || null, door: payload.unitDoor || null, unitType: "Vivienda" }
  });
}

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const { id } = await params;
  const owner = await prisma.user.findUnique({ where: { id }, include: { community: true, propertyUnit: true, reportedIncidents: true, reservations: true, messageLogs: true } });
  if (!session?.user || !owner || !canReadOwner(session.user, owner)) return jsonError("No autorizado", 403);
  return NextResponse.json(owner);
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const { id } = await params;
  const existing = await prisma.user.findUnique({ where: { id }, select: { id: true, communityId: true } });
  if (!session?.user || !existing || !canEditOwner(session.user.role) || !canReadOwner(session.user, existing)) return jsonError("No autorizado", 403);

  const payload = (await request.json()) as OwnerPayload;
  validateOwnerPayload(payload);
  if (session.user.role !== "SUPERADMIN" && payload.communityId !== session.user.communityId) return jsonError("No autorizado", 403);

  const unit = await upsertUnit(payload);
  const owner = await prisma.user.update({ where: { id }, data: {
    name: payload.name, email: payload.email, phone: payload.whatsappPhone || null, dniNie: payload.dniNie || null,
    whatsappPhone: payload.whatsappPhone || null, preferredLanguage: payload.preferredLanguage, ownerType: payload.ownerType,
    ownerStatus: payload.ownerStatus, allowsWhatsapp: payload.allowsWhatsapp, internalNotes: payload.internalNotes || null,
    portal: payload.portal || null, unitFloor: payload.unitFloor || null, unitDoor: payload.unitDoor || null,
    role: ownerTypeToUserRole(payload.ownerType), communityId: payload.communityId, propertyUnitId: unit.id
  } });

  return NextResponse.json(owner);
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const { id } = await params;
  if (!session?.user || !canDeleteOwner(session.user.role)) return jsonError("No autorizado", 403);

  const blockers = await prisma.user.findUnique({ where: { id }, select: { _count: { select: {
    reportedIncidents: { where: { status: { in: [IncidentStatus.OPEN, IncidentStatus.IN_PROGRESS] } } },
    reservations: { where: { startsAt: { gte: new Date() }, status: { in: [ReservationStatus.PENDING, ReservationStatus.APPROVED] } } }
  } } } });
  if (!blockers) return jsonError("Propietario no encontrado", 404);
  if (blockers._count.reportedIncidents > 0 || blockers._count.reservations > 0) return jsonError("No se puede eliminar con incidencias abiertas o reservas activas.", 409);

  await prisma.user.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}