import { IncidentCategory, IncidentPriority, IncidentStatus, IncidentUrgency, IncidentWorkflowStatus, UserRole } from "@prisma/client";
import type { Session } from "next-auth";
import { prisma } from "@/lib/prisma";

export const categoryOptions = [
  [IncidentCategory.WATER, "Agua"], [IncidentCategory.ELECTRICITY, "Electricidad"], [IncidentCategory.ELEVATOR, "Ascensor"],
  [IncidentCategory.CLEANING, "Limpieza"], [IncidentCategory.GARDENS, "Jardines"], [IncidentCategory.POOL, "Piscina"],
  [IncidentCategory.GARAGE, "Garaje"], [IncidentCategory.SECURITY, "Seguridad"], [IncidentCategory.NOISE, "Ruidos"],
  [IncidentCategory.PESTS, "Plagas"], [IncidentCategory.OTHER, "Otros"]
] as const;
export const urgencyOptions = [[IncidentUrgency.LOW,"Baja"],[IncidentUrgency.MEDIUM,"Media"],[IncidentUrgency.HIGH,"Alta"],[IncidentUrgency.EMERGENCY,"Emergencia"]] as const;
export const workflowStatusOptions = [[IncidentWorkflowStatus.NEW,"Nueva"],[IncidentWorkflowStatus.UNDER_REVIEW,"En revision"],[IncidentWorkflowStatus.ASSIGNED,"Asignada"],[IncidentWorkflowStatus.IN_PROGRESS,"En proceso"],[IncidentWorkflowStatus.PENDING_PROVIDER,"Pendiente proveedor"],[IncidentWorkflowStatus.RESOLVED,"Resuelta"],[IncidentWorkflowStatus.CLOSED,"Cerrada"],[IncidentWorkflowStatus.REJECTED,"Rechazada"]] as const;

export function canAccessIncidents(role: UserRole | undefined) { return Boolean(role); }
export function canCreateIncident(role: UserRole | undefined) { return role === "SUPERADMIN" || role === "ADMINISTRATOR" || role === "OWNER"; }
export function canEditIncident(role: UserRole | undefined) { return role === "SUPERADMIN" || role === "ADMINISTRATOR"; }
export function canDeleteIncident(role: UserRole | undefined) { return role === "SUPERADMIN"; }
export function canChangeIncidentStatus(role: UserRole | undefined, next?: IncidentWorkflowStatus) {
  if (role === "SUPERADMIN" || role === "ADMINISTRATOR") return true;
  if (role === "PROVIDER") return next === IncidentWorkflowStatus.IN_PROGRESS || next === IncidentWorkflowStatus.RESOLVED;
  return false;
}
export function canCommentIncident(role: UserRole | undefined) { return role === "PRESIDENT" || role === "PROVIDER" || role === "ADMINISTRATOR" || role === "SUPERADMIN"; }

export function incidentScopeWhere(user: Session["user"]) {
  if (user.role === "SUPERADMIN") return {};
  if (user.role === "OWNER") return { reporterId: user.id };
  if (user.role === "PROVIDER") return { provider: { users: { some: { id: user.id } } } };
  return { communityId: user.communityId ?? "__no-community__" };
}

export function mapWorkflowToLegacy(status: IncidentWorkflowStatus) {
  if (status === IncidentWorkflowStatus.RESOLVED) return IncidentStatus.RESOLVED;
  if (status === IncidentWorkflowStatus.CLOSED || status === IncidentWorkflowStatus.REJECTED) return IncidentStatus.CLOSED;
  if (status === IncidentWorkflowStatus.IN_PROGRESS || status === IncidentWorkflowStatus.ASSIGNED || status === IncidentWorkflowStatus.PENDING_PROVIDER) return IncidentStatus.IN_PROGRESS;
  return IncidentStatus.OPEN;
}
export function mapUrgencyToLegacy(urgency: IncidentUrgency) {
  if (urgency === IncidentUrgency.EMERGENCY) return IncidentPriority.URGENT;
  if (urgency === IncidentUrgency.HIGH) return IncidentPriority.HIGH;
  if (urgency === IncidentUrgency.LOW) return IncidentPriority.LOW;
  return IncidentPriority.MEDIUM;
}
export async function nextTicketNumber() {
  const year = new Date().getFullYear();
  const prefix = `INC-${year}-`;
  const last = await prisma.incident.findFirst({ where: { ticketNumber: { startsWith: prefix } }, orderBy: { ticketNumber: "desc" }, select: { ticketNumber: true } });
  const next = last?.ticketNumber ? Number(last.ticketNumber.slice(prefix.length)) + 1 : 1;
  return `${prefix}${String(next).padStart(6, "0")}`;
}
export function parseIncidentFormData(formData: FormData) {
  const workflowStatus = parseEnum(IncidentWorkflowStatus, String(formData.get("workflowStatus") ?? IncidentWorkflowStatus.NEW));
  const urgency = parseEnum(IncidentUrgency, String(formData.get("urgency") ?? IncidentUrgency.MEDIUM));
  return {
    communityId: String(formData.get("communityId") ?? ""), reporterId: String(formData.get("reporterId") ?? ""), propertyUnitId: String(formData.get("propertyUnitId") ?? "") || null,
    category: parseEnum(IncidentCategory, String(formData.get("category") ?? IncidentCategory.OTHER)), urgency, workflowStatus,
    description: String(formData.get("description") ?? "").trim(), providerId: String(formData.get("providerId") ?? "") || null,
    estimatedCost: formData.get("estimatedCost") ? Number(formData.get("estimatedCost")) : null, internalNotes: String(formData.get("internalNotes") ?? "").trim(),
    photoUrls: String(formData.get("photoUrls") ?? "").split(/\r?\n/).map((v) => v.trim()).filter(Boolean)
  };
}
function parseEnum<T extends Record<string,string>>(obj:T,value:string){ return Object.values(obj).includes(value) ? value as T[keyof T] : Object.values(obj)[0] as T[keyof T]; }