import type { UserRole } from "@prisma/client";

const permissionsByRole: Record<UserRole, string[]> = {
  SUPERADMIN: ["dashboard:view", "community:manage", "users:manage", "system:manage"],
  ADMINISTRATOR: ["dashboard:view", "community:manage", "users:manage"],
  PRESIDENT: ["dashboard:view", "community:view", "incidents:manage"],
  OWNER: ["dashboard:view", "incidents:create", "reservations:create"],
  PROVIDER: ["dashboard:view", "incidents:update"]
};

export function hasPermission(role: UserRole | undefined, permission: string) {
  if (!role) {
    return false;
  }

  return permissionsByRole[role].includes(permission);
}

export function hasAnyRole(role: UserRole | undefined, allowedRoles: UserRole[]) {
  return Boolean(role && allowedRoles.includes(role));
}

export { permissionsByRole };
