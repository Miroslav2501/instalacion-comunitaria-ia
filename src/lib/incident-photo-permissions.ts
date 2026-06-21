import type { Incident, UserRole } from "@prisma/client";

export function canUploadIncidentPhoto(role: UserRole | undefined, userId: string | undefined, incident: Pick<Incident, "reporterId" | "providerId" | "communityId"> & { provider?: { users: { id: string }[] } | null }) {
  if (role === "SUPERADMIN" || role === "ADMINISTRATOR") return true;
  if (role === "OWNER") return incident.reporterId === userId;
  if (role === "PROVIDER") return Boolean(incident.provider?.users.some((user) => user.id === userId));
  return false;
}

export function canDeleteIncidentPhoto(role: UserRole | undefined) {
  return role === "SUPERADMIN" || role === "ADMINISTRATOR";
}
