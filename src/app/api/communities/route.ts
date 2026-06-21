import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { canAccessCommunities, canCreateCommunity, communityScopeWhere } from "@/lib/community-access";
import { slugify, validateCommunityPayload, type CommunityPayload } from "@/lib/community-validation";

function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

async function uniqueSlug(name: string) {
  const base = slugify(name) || "comunidad";
  let slug = base;
  let suffix = 1;

  while (await prisma.community.findUnique({ where: { slug }, select: { id: true } })) {
    suffix += 1;
    slug = `${base}-${suffix}`;
  }

  return slug;
}

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user || !canAccessCommunities(session.user.role)) {
    return jsonError("No autorizado", 403);
  }

  const searchParams = request.nextUrl.searchParams;
  const search = searchParams.get("search")?.trim();
  const island = searchParams.get("island")?.trim();
  const page = Math.max(Number(searchParams.get("page") ?? 1), 1);
  const pageSize = Math.min(Math.max(Number(searchParams.get("pageSize") ?? 10), 1), 50);
  const sort = searchParams.get("sort") === "desc" ? "desc" : "asc";

  const where: Prisma.CommunityWhereInput = {
    ...communityScopeWhere(session.user),
    ...(search ? { name: { contains: search, mode: "insensitive" } } : {}),
    ...(island ? { island } : {})
  };

  const [items, total] = await Promise.all([
    prisma.community.findMany({
      where,
      orderBy: { name: sort },
      skip: (page - 1) * pageSize,
      take: pageSize,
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
    }),
    prisma.community.count({ where })
  ]);

  return NextResponse.json({ items, total, page, pageSize });
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user || !canCreateCommunity(session.user.role)) {
    return jsonError("No autorizado", 403);
  }

  const payload = (await request.json()) as CommunityPayload;
  validateCommunityPayload(payload);

  const community = await prisma.community.create({
    data: {
      ...payload,
      slug: await uniqueSlug(payload.name),
      province: "Las Palmas",
      country: "Espana"
    }
  });

  return NextResponse.json(community, { status: 201 });
}