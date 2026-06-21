import { redirect } from "next/navigation";
import type { UserRole } from "@prisma/client";
import { auth } from "@/auth";
import { hasAnyRole } from "@/lib/permissions";

export async function requireUser() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  return session.user;
}

export async function requireRole(allowedRoles: UserRole[]) {
  const user = await requireUser();

  if (!hasAnyRole(user.role, allowedRoles)) {
    redirect("/dashboard?error=forbidden");
  }

  return user;
}
