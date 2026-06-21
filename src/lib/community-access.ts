import type { Session } from "next-auth";
import type { UserRole } from "@prisma/client";

export function canAccessCommunities(role: UserRole | undefined) {
  return role === "SUPERADMIN" || role === "ADMINISTRATOR" || role === "PRESIDENT";
}

export function canCreateCommunity(role: UserRole | undefined) {
  return role === "SUPERADMIN" || role === "ADMINISTRATOR";
}

export function canEditCommunity(role: UserRole | undefined) {
  return role === "SUPERADMIN" || role === "ADMINISTRATOR";
}

export function canDeleteCommunity(role: UserRole | undefined) {
  return role === "SUPERADMIN";
}

export function communityScopeWhere(user: Session["user"]) {
  if (user.role === "SUPERADMIN") {
    return {};
  }

  return { id: user.communityId ?? "__no-community__" };
}

export function canReadCommunity(user: Session["user"], communityId: string) {
  return user.role === "SUPERADMIN" || user.communityId === communityId;
}