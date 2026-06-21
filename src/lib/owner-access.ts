import type { Session } from "next-auth";
import type { UserRole } from "@prisma/client";

export function canAccessOwners(role: UserRole | undefined) {
  return role === "SUPERADMIN" || role === "ADMINISTRATOR" || role === "PRESIDENT" || role === "OWNER";
}

export function canCreateOwner(role: UserRole | undefined) {
  return role === "SUPERADMIN" || role === "ADMINISTRATOR";
}

export function canEditOwner(role: UserRole | undefined) {
  return role === "SUPERADMIN" || role === "ADMINISTRATOR";
}

export function canDeleteOwner(role: UserRole | undefined) {
  return role === "SUPERADMIN";
}

export function ownerScopeWhere(user: Session["user"]) {
  if (user.role === "SUPERADMIN") return {};
  if (user.role === "OWNER") return { id: user.id };
  return { communityId: user.communityId ?? "__no-community__" };
}

export function canReadOwner(user: Session["user"], owner: { id: string; communityId: string | null }) {
  if (user.role === "SUPERADMIN") return true;
  if (user.role === "OWNER") return user.id === owner.id;
  return user.communityId === owner.communityId;
}