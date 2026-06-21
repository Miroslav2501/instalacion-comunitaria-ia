"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { canCreateCommunity, canDeleteCommunity, canEditCommunity, canReadCommunity } from "@/lib/community-access";
import { parseCommunityFormData, slugify } from "@/lib/community-validation";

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

export async function createCommunityAction(formData: FormData) {
  const user = await requireUser();
  if (!canCreateCommunity(user.role)) {
    redirect("/dashboard?error=forbidden");
  }

  const payload = parseCommunityFormData(formData);
  const community = await prisma.community.create({
    data: {
      ...payload,
      municipality: payload.municipality || payload.city,
      slug: await uniqueSlug(payload.name),
      province: "Las Palmas",
      country: "Espana"
    }
  });

  revalidatePath("/dashboard/communities");
  redirect(`/dashboard/communities/${community.id}`);
}

export async function updateCommunityAction(id: string, formData: FormData) {
  const user = await requireUser();
  if (!canEditCommunity(user.role) || !canReadCommunity(user, id)) {
    redirect("/dashboard?error=forbidden");
  }

  const payload = parseCommunityFormData(formData);
  await prisma.community.update({
    where: { id },
    data: {
      ...payload,
      municipality: payload.municipality || payload.city,
      province: "Las Palmas",
      country: "Espana"
    }
  });

  revalidatePath("/dashboard/communities");
  revalidatePath(`/dashboard/communities/${id}`);
  redirect(`/dashboard/communities/${id}`);
}

export async function deleteCommunityAction(id: string) {
  const user = await requireUser();
  if (!canDeleteCommunity(user.role)) {
    redirect("/dashboard?error=forbidden");
  }

  const community = await prisma.community.findUnique({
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

  if (!community) {
    redirect("/dashboard/communities?error=not-found");
  }

  if (community._count.users > 0 || community._count.incidents > 0) {
    redirect(`/dashboard/communities/${id}?error=delete-blocked`);
  }

  await prisma.community.delete({ where: { id } });
  revalidatePath("/dashboard/communities");
  redirect("/dashboard/communities");
}