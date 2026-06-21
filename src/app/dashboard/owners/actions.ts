"use server";

import bcrypt from "bcryptjs";
import { IncidentStatus, ReservationStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { canCreateOwner, canDeleteOwner, canEditOwner, canReadOwner } from "@/lib/owner-access";
import { ownerTypeToUserRole, parseOwnerFormData } from "@/lib/owner-validation";

async function upsertPropertyUnit(input: { communityId: string; label: string; portal: string; floor: string; door: string }) {
  return prisma.propertyUnit.upsert({
    where: { communityId_label: { communityId: input.communityId, label: input.label } },
    update: { portal: input.portal || null, floor: input.floor || null, door: input.door || null },
    create: {
      communityId: input.communityId,
      label: input.label,
      portal: input.portal || null,
      floor: input.floor || null,
      door: input.door || null,
      unitType: "Vivienda"
    }
  });
}

export async function createOwnerAction(formData: FormData) {
  const user = await requireUser();
  if (!canCreateOwner(user.role)) redirect("/dashboard?error=forbidden");

  const payload = parseOwnerFormData(formData);
  if (user.role !== "SUPERADMIN" && payload.communityId !== user.communityId) redirect("/dashboard?error=forbidden");

  const propertyUnit = await upsertPropertyUnit({
    communityId: payload.communityId,
    label: payload.propertyUnitLabel,
    portal: payload.portal,
    floor: payload.unitFloor,
    door: payload.unitDoor
  });

  const owner = await prisma.user.create({
    data: {
      name: payload.name,
      email: payload.email,
      passwordHash: await bcrypt.hash("Comunidad123!", 12),
      phone: payload.whatsappPhone || null,
      dniNie: payload.dniNie || null,
      whatsappPhone: payload.whatsappPhone || null,
      preferredLanguage: payload.preferredLanguage,
      ownerType: payload.ownerType,
      ownerStatus: payload.ownerStatus,
      allowsWhatsapp: payload.allowsWhatsapp,
      internalNotes: payload.internalNotes || null,
      portal: payload.portal || null,
      unitFloor: payload.unitFloor || null,
      unitDoor: payload.unitDoor || null,
      role: ownerTypeToUserRole(payload.ownerType),
      communityId: payload.communityId,
      propertyUnitId: propertyUnit.id
    }
  });

  revalidatePath("/dashboard/owners");
  redirect(`/dashboard/owners/${owner.id}`);
}

export async function updateOwnerAction(id: string, formData: FormData) {
  const user = await requireUser();
  if (!canEditOwner(user.role)) redirect("/dashboard?error=forbidden");

  const existing = await prisma.user.findUnique({ where: { id }, select: { id: true, communityId: true } });
  if (!existing || !canReadOwner(user, existing)) redirect("/dashboard?error=forbidden");

  const payload = parseOwnerFormData(formData);
  if (user.role !== "SUPERADMIN" && payload.communityId !== user.communityId) redirect("/dashboard?error=forbidden");

  const propertyUnit = await upsertPropertyUnit({
    communityId: payload.communityId,
    label: payload.propertyUnitLabel,
    portal: payload.portal,
    floor: payload.unitFloor,
    door: payload.unitDoor
  });

  await prisma.user.update({
    where: { id },
    data: {
      name: payload.name,
      email: payload.email,
      phone: payload.whatsappPhone || null,
      dniNie: payload.dniNie || null,
      whatsappPhone: payload.whatsappPhone || null,
      preferredLanguage: payload.preferredLanguage,
      ownerType: payload.ownerType,
      ownerStatus: payload.ownerStatus,
      allowsWhatsapp: payload.allowsWhatsapp,
      internalNotes: payload.internalNotes || null,
      portal: payload.portal || null,
      unitFloor: payload.unitFloor || null,
      unitDoor: payload.unitDoor || null,
      role: ownerTypeToUserRole(payload.ownerType),
      communityId: payload.communityId,
      propertyUnitId: propertyUnit.id
    }
  });

  revalidatePath("/dashboard/owners");
  revalidatePath(`/dashboard/owners/${id}`);
  redirect(`/dashboard/owners/${id}`);
}

export async function deleteOwnerAction(id: string) {
  const user = await requireUser();
  if (!canDeleteOwner(user.role)) redirect("/dashboard?error=forbidden");

  const blockers = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      communityId: true,
      _count: {
        select: {
          reportedIncidents: { where: { status: { in: [IncidentStatus.OPEN, IncidentStatus.IN_PROGRESS] } } },
          reservations: { where: { startsAt: { gte: new Date() }, status: { in: [ReservationStatus.PENDING, ReservationStatus.APPROVED] } } }
        }
      }
    }
  });

  if (!blockers) redirect("/dashboard/owners?error=not-found");
  if (blockers._count.reportedIncidents > 0 || blockers._count.reservations > 0) redirect(`/dashboard/owners/${id}?error=delete-blocked`);

  await prisma.user.delete({ where: { id } });
  revalidatePath("/dashboard/owners");
  redirect("/dashboard/owners");
}