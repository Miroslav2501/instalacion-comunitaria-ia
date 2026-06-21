import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { OwnerType, PreferredLanguage, Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { canAccessOwners, canCreateOwner, ownerScopeWhere } from "@/lib/owner-access";
import { ownerTypeToUserRole, validateOwnerPayload, type OwnerPayload } from "@/lib/owner-validation";

function jsonError(message: string, status = 400) { return NextResponse.json({ error: message }, { status }); }

async function upsertUnit(payload: OwnerPayload) {
  return prisma.propertyUnit.upsert({
    where: { communityId_label: { communityId: payload.communityId, label: payload.propertyUnitLabel } },
    update: { portal: payload.portal || null, floor: payload.unitFloor || null, door: payload.unitDoor || null },
    create: { communityId: payload.communityId, label: payload.propertyUnitLabel, portal: payload.portal || null, floor: payload.unitFloor || null, door: payload.unitDoor || null, unitType: "Vivienda" }
  });
}

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user || !canAccessOwners(session.user.role)) return jsonError("No autorizado", 403);

  const searchParams = request.nextUrl.searchParams;
  const search = searchParams.get("search")?.trim();
  const communityId = searchParams.get("communityId")?.trim();
  const ownerType = searchParams.get("ownerType") as OwnerType | null;
  const language = searchParams.get("language") as PreferredLanguage | null;
  const page = Math.max(Number(searchParams.get("page") ?? 1), 1);
  const pageSize = Math.min(Math.max(Number(searchParams.get("pageSize") ?? 10), 1), 50);

  const where: Prisma.UserWhereInput = {
    ...ownerScopeWhere(session.user),
    ownerType: { not: null },
    ...(communityId ? { communityId } : {}),
    ...(ownerType ? { ownerType } : {}),
    ...(language ? { preferredLanguage: language } : {}),
    ...(search ? { OR: [
      { name: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
      { whatsappPhone: { contains: search, mode: "insensitive" } },
      { phone: { contains: search, mode: "insensitive" } },
      { propertyUnit: { label: { contains: search, mode: "insensitive" } } }
    ] } : {})
  };

  const [items, total] = await Promise.all([
    prisma.user.findMany({ where, include: { community: true, propertyUnit: true }, orderBy: { name: "asc" }, skip: (page - 1) * pageSize, take: pageSize }),
    prisma.user.count({ where })
  ]);

  return NextResponse.json({ items, total, page, pageSize });
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user || !canCreateOwner(session.user.role)) return jsonError("No autorizado", 403);

  const payload = (await request.json()) as OwnerPayload;
  validateOwnerPayload(payload);
  if (session.user.role !== "SUPERADMIN" && payload.communityId !== session.user.communityId) return jsonError("No autorizado", 403);

  const unit = await upsertUnit(payload);
  const owner = await prisma.user.create({ data: {
    name: payload.name, email: payload.email, passwordHash: await bcrypt.hash("Comunidad123!", 12), phone: payload.whatsappPhone || null,
    dniNie: payload.dniNie || null, whatsappPhone: payload.whatsappPhone || null, preferredLanguage: payload.preferredLanguage,
    ownerType: payload.ownerType, ownerStatus: payload.ownerStatus, allowsWhatsapp: payload.allowsWhatsapp, internalNotes: payload.internalNotes || null,
    portal: payload.portal || null, unitFloor: payload.unitFloor || null, unitDoor: payload.unitDoor || null,
    role: ownerTypeToUserRole(payload.ownerType), communityId: payload.communityId, propertyUnitId: unit.id
  } });

  return NextResponse.json(owner, { status: 201 });
}