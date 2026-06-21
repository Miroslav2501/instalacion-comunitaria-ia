"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { IncidentWorkflowStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { canChangeIncidentStatus, canCreateIncident, canDeleteIncident, canEditIncident, mapUrgencyToLegacy, mapWorkflowToLegacy, nextTicketNumber, parseIncidentFormData } from "@/lib/incident-utils";
import { canDeleteIncidentPhoto, canUploadIncidentPhoto } from "@/lib/incident-photo-permissions";
import { getIncidentImageFiles, removeIncidentPhotoFromStorage, uploadIncidentPhotos } from "@/lib/incident-photo-upload";

function titleFromDescription(description: string) { return description.split(".")[0].slice(0, 80) || "Incidencia"; }

export async function createIncidentAction(formData: FormData) {
  const user = await requireUser();
  if (!canCreateIncident(user.role)) redirect("/dashboard?error=forbidden");
  const payload = parseIncidentFormData(formData);
  if (user.role !== "SUPERADMIN" && user.role !== "ADMINISTRATOR" && payload.reporterId !== user.id) redirect("/dashboard?error=forbidden");
  if (user.role !== "SUPERADMIN" && user.role !== "OWNER" && payload.communityId !== user.communityId) redirect("/dashboard?error=forbidden");
  const incident = await prisma.incident.create({ data: { ticketNumber: await nextTicketNumber(), title: titleFromDescription(payload.description), description: payload.description, category: payload.category, urgency: payload.urgency, workflowStatus: payload.workflowStatus, status: mapWorkflowToLegacy(payload.workflowStatus), priority: mapUrgencyToLegacy(payload.urgency), estimatedCost: payload.estimatedCost, internalNotes: payload.internalNotes || null, communityId: payload.communityId, reporterId: payload.reporterId, propertyUnitId: payload.propertyUnitId, providerId: payload.providerId, histories: { create: { userId: user.id, newStatus: payload.workflowStatus, comment: "Incidencia creada" } } } });
  await uploadIncidentPhotos({ incidentId: incident.id, communityId: incident.communityId, files: getIncidentImageFiles(formData) });
  revalidatePath("/dashboard/incidents"); redirect(`/dashboard/incidents/${incident.id}`);
}

export async function updateIncidentAction(id: string, formData: FormData) {
  const user = await requireUser(); if (!canEditIncident(user.role)) redirect("/dashboard?error=forbidden");
  const current = await prisma.incident.findUnique({ where: { id }, select: { workflowStatus: true, communityId: true } });
  if (!current || (user.role !== "SUPERADMIN" && current.communityId !== user.communityId)) redirect("/dashboard?error=forbidden");
  const payload = parseIncidentFormData(formData);
  const incident = await prisma.incident.update({ where: { id }, data: { title: titleFromDescription(payload.description), description: payload.description, category: payload.category, urgency: payload.urgency, workflowStatus: payload.workflowStatus, status: mapWorkflowToLegacy(payload.workflowStatus), priority: mapUrgencyToLegacy(payload.urgency), estimatedCost: payload.estimatedCost, internalNotes: payload.internalNotes || null, communityId: payload.communityId, reporterId: payload.reporterId, propertyUnitId: payload.propertyUnitId, providerId: payload.providerId, resolvedAt: payload.workflowStatus === IncidentWorkflowStatus.RESOLVED || payload.workflowStatus === IncidentWorkflowStatus.CLOSED ? new Date() : null, histories: current.workflowStatus !== payload.workflowStatus ? { create: { userId: user.id, previousStatus: current.workflowStatus, newStatus: payload.workflowStatus, comment: "Estado actualizado desde edicion" } } : undefined } });
  await uploadIncidentPhotos({ incidentId: incident.id, communityId: incident.communityId, files: getIncidentImageFiles(formData) });
  revalidatePath("/dashboard/incidents"); revalidatePath(`/dashboard/incidents/${id}`); redirect(`/dashboard/incidents/${incident.id}`);
}

export async function deleteIncidentAction(id: string) { const user = await requireUser(); if (!canDeleteIncident(user.role)) redirect("/dashboard?error=forbidden"); await prisma.incident.delete({ where: { id } }); revalidatePath("/dashboard/incidents"); redirect("/dashboard/incidents"); }
export async function changeIncidentStatusAction(id: string, formData: FormData) { const user = await requireUser(); const next = String(formData.get("workflowStatus")) as IncidentWorkflowStatus; if (!canChangeIncidentStatus(user.role, next)) redirect("/dashboard?error=forbidden"); const current = await prisma.incident.findUnique({ where: { id }, select: { workflowStatus: true, communityId: true, provider: { select: { users: { select: { id: true } } } } } }); if (!current) redirect("/dashboard/incidents"); if (user.role !== "SUPERADMIN" && user.role !== "ADMINISTRATOR" && user.role !== "PROVIDER" && current.communityId !== user.communityId) redirect("/dashboard?error=forbidden"); await prisma.incident.update({ where: { id }, data: { workflowStatus: next, status: mapWorkflowToLegacy(next), resolvedAt: next === IncidentWorkflowStatus.RESOLVED || next === IncidentWorkflowStatus.CLOSED ? new Date() : null, histories: { create: { userId: user.id, previousStatus: current.workflowStatus, newStatus: next, comment: String(formData.get("comment") ?? "") } } } }); revalidatePath(`/dashboard/incidents/${id}`); redirect(`/dashboard/incidents/${id}`); }
export async function addIncidentPhotosAction(id: string, formData: FormData) { const user = await requireUser(); const incident = await prisma.incident.findUnique({ where: { id }, include: { provider: { select: { users: { select: { id: true } } } } } }); if (!incident || (user.role === "ADMINISTRATOR" && incident.communityId !== user.communityId) || !canUploadIncidentPhoto(user.role, user.id, incident)) redirect("/dashboard?error=forbidden"); const uploaded = await uploadIncidentPhotos({ incidentId: id, communityId: incident.communityId, files: getIncidentImageFiles(formData) }); if (uploaded.length) await prisma.incidentHistory.create({ data: { incidentId: id, userId: user.id, newStatus: incident.workflowStatus, comment: "Fotos anadidas" } }); revalidatePath(`/dashboard/incidents/${id}`); redirect(`/dashboard/incidents/${id}`); }
export async function deleteIncidentPhotoAction(id: string, photoId: string) { const user = await requireUser(); const photo = await prisma.incidentPhoto.findUnique({ where: { id: photoId }, include: { incident: { include: { provider: { select: { users: { select: { id: true } } } } } } } }); if (!photo || photo.incidentId !== id || (user.role === "ADMINISTRATOR" && photo.incident.communityId !== user.communityId) || !canDeleteIncidentPhoto(user.role)) redirect("/dashboard?error=forbidden"); await removeIncidentPhotoFromStorage(photo.storagePath); await prisma.incidentPhoto.delete({ where: { id: photoId } }); revalidatePath(`/dashboard/incidents/${id}`); redirect(`/dashboard/incidents/${id}`); }
