/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { canChangeIncidentStatus, canDeleteIncident, canEditIncident, workflowStatusOptions } from "@/lib/incident-utils";
import { canDeleteIncidentPhoto, canUploadIncidentPhoto } from "@/lib/incident-photo-permissions";
import { IncidentForm } from "@/components/incidents/incident-form";
import { IncidentPhotoInput } from "@/components/incidents/incident-photo-input";
import { StatusBadge, UrgencyBadge } from "@/components/incidents/incident-badges";
import { DeletePhotoButton } from "@/components/incidents/delete-photo-button";
import { addIncidentPhotosAction, changeIncidentStatusAction, deleteIncidentAction, deleteIncidentPhotoAction, updateIncidentAction } from "../actions";

export default async function IncidentDetail({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const incident = await prisma.incident.findUnique({
    where: { id },
    include: {
      community: true,
      reporter: true,
      propertyUnit: true,
      provider: { include: { users: { select: { id: true } } } },
      photos: { orderBy: { createdAt: "desc" } },
      histories: { include: { user: true }, orderBy: { createdAt: "desc" } }
    }
  });

  if (!incident) notFound();
  if (user.role !== "SUPERADMIN" && user.role !== "PROVIDER" && user.role !== "OWNER" && incident.communityId !== user.communityId) notFound();
  if (user.role === "OWNER" && incident.reporterId !== user.id) notFound();
  if (user.role === "PROVIDER" && !incident.provider?.users.some((providerUser) => providerUser.id === user.id)) notFound();

  const [communities, reporters, units, providers] = await Promise.all([
    prisma.community.findMany({ where: user.role === "SUPERADMIN" ? {} : { id: user.communityId ?? "__no" }, select: { id: true, name: true } }),
    prisma.user.findMany({ where: { communityId: incident.communityId, ownerType: { not: null } }, select: { id: true, name: true, email: true } }),
    prisma.propertyUnit.findMany({ where: { communityId: incident.communityId }, select: { id: true, label: true } }),
    prisma.provider.findMany({ where: { communityId: incident.communityId }, select: { id: true, name: true } })
  ]);

  const update = updateIncidentAction.bind(null, id);
  const del = deleteIncidentAction.bind(null, id);
  const statusAction = changeIncidentStatusAction.bind(null, id);
  const addPhotos = addIncidentPhotosAction.bind(null, id);
  const canUploadPhotos = canUploadIncidentPhoto(user.role, user.id, incident);
  const canDeletePhotos = canDeleteIncidentPhoto(user.role);

  return (
    <main className="min-h-screen bg-background px-5 py-6">
      <section className="mx-auto max-w-7xl space-y-6">
        <div className="rounded-lg border border-foreground/10 bg-white p-6 shadow-soft">
          <Link href="/dashboard/incidents" className="inline-flex items-center gap-2 text-sm text-foreground/60 hover:text-primary"><ArrowLeft size={16} /> Volver</Link>
          <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">{incident.ticketNumber}</p>
              <h1 className="mt-3 text-3xl font-semibold">{incident.title}</h1>
              <p className="mt-3 text-sm text-foreground/65">{incident.community.name} · {incident.reporter.name} · {incident.propertyUnit?.label ?? "Sin vivienda"}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <UrgencyBadge urgency={incident.urgency} />
              <StatusBadge status={incident.workflowStatus} />
              {canDeleteIncident(user.role) && <form action={del}><button className="rounded-md border border-red-200 px-4 py-2 text-sm font-semibold text-red-700">Eliminar</button></form>}
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="rounded-lg border border-foreground/10 bg-white p-6">
            <h2 className="font-semibold">Descripcion</h2>
            <p className="mt-3 text-sm leading-6 text-foreground/70">{incident.description}</p>
            <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-foreground/50">Categoria</dt><dd>{incident.category}</dd></div>
              <div><dt className="text-foreground/50">Proveedor</dt><dd>{incident.provider?.name ?? "Sin asignar"}</dd></div>
              <div><dt className="text-foreground/50">Coste estimado</dt><dd>{incident.estimatedCost?.toString() ?? "No indicado"}</dd></div>
              <div><dt className="text-foreground/50">Resolucion</dt><dd>{incident.resolvedAt?.toLocaleDateString("es-ES") ?? "Pendiente"}</dd></div>
            </dl>
          </section>

          <section className="rounded-lg border border-foreground/10 bg-white p-6">
            <h2 className="font-semibold">Cambiar estado</h2>
            <form action={statusAction} className="mt-4 space-y-3">
              <select name="workflowStatus" defaultValue={incident.workflowStatus} className="w-full rounded-md border px-3 py-2">{workflowStatusOptions.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              <textarea name="comment" placeholder="Comentario" className="w-full rounded-md border px-3 py-2" />
              <button disabled={!canChangeIncidentStatus(user.role)} className="rounded-md bg-foreground px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">Actualizar estado</button>
            </form>
          </section>
        </div>

        <section className="rounded-lg border border-foreground/10 bg-white p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-semibold">Fotos</h2>
            <span className="text-sm text-foreground/55">{incident.photos.length} imagen(es)</span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {incident.photos.map((photo) => (
              <div key={photo.id} className="overflow-hidden rounded-md border border-foreground/10 bg-background">
                <a href={photo.url} target="_blank" rel="noreferrer" className="group block">
                  <img src={photo.url} alt={photo.altText ?? "Foto de incidencia"} className="h-32 w-full object-cover transition group-hover:opacity-90" />
                  <span className="flex items-center gap-1 px-3 py-2 text-xs text-foreground/60"><ExternalLink size={13} /> Abrir grande</span>
                </a>
                {canDeletePhotos && <div className="border-t border-foreground/10 p-3"><DeletePhotoButton action={deleteIncidentPhotoAction.bind(null, id, photo.id)} /></div>}
              </div>
            ))}
            {incident.photos.length === 0 && <p className="text-sm text-foreground/55">Todavia no hay fotos en esta incidencia.</p>}
          </div>
          {canUploadPhotos && (
            <form action={addPhotos} className="mt-5 space-y-3">
              <IncidentPhotoInput />
              <button className="rounded-md bg-foreground px-4 py-2 text-sm font-semibold text-white">Anadir fotos</button>
            </form>
          )}
        </section>

        <section className="rounded-lg border border-foreground/10 bg-white p-6">
          <h2 className="font-semibold">Historial de cambios</h2>
          <div className="mt-4 space-y-3">{incident.histories.map((h) => <div key={h.id} className="rounded-md bg-background p-3 text-sm"><p className="font-medium">{h.previousStatus ?? "Inicio"} {"->"} {h.newStatus}</p><p className="text-foreground/55">{h.comment ?? "Sin comentario"} · {h.user?.name ?? "Sistema"} · {h.createdAt.toLocaleString("es-ES")}</p></div>)}</div>
        </section>

        {canEditIncident(user.role) && (
          <section className="rounded-lg border border-foreground/10 bg-white p-6">
            <h2 className="font-semibold">Editar incidencia</h2>
            <div className="mt-5"><IncidentForm incident={incident} action={update} communities={communities} reporters={reporters} units={units} providers={providers} submitLabel="Guardar cambios" /></div>
          </section>
        )}
      </section>
    </main>
  );
}
