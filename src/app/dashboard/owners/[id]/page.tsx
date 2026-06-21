import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft, CalendarClock, Home, Mail, MessageSquareText, UserRound } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { canDeleteOwner, canEditOwner, canReadOwner } from "@/lib/owner-access";
import { OwnerForm } from "@/components/owners/owner-form";
import { DeleteOwnerButton } from "@/components/owners/delete-owner-button";
import { updateOwnerAction, deleteOwnerAction } from "../actions";

type OwnerDetailPageProps = { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> };

export default async function OwnerDetailPage({ params, searchParams }: OwnerDetailPageProps) {
  const user = await requireUser();
  const { id } = await params;
  const query = await searchParams;

  const owner = await prisma.user.findUnique({
    where: { id },
    include: {
      community: true,
      propertyUnit: true,
      reportedIncidents: { orderBy: { createdAt: "desc" }, take: 8 },
      reservations: { orderBy: { startsAt: "desc" }, take: 8 },
      messageLogs: { orderBy: { createdAt: "desc" }, take: 8 }
    }
  });

  if (!owner) notFound();

  if (!canReadOwner(user, owner)) {
    return (
      <main className="min-h-screen bg-background px-6 py-8">
        <section className="mx-auto max-w-4xl rounded-lg border border-foreground/10 bg-white p-8 shadow-soft">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Sin acceso</p>
          <h1 className="mt-4 text-3xl font-semibold text-foreground">Perfil no disponible</h1>
          <p className="mt-3 text-sm text-foreground/65">Tu rol solo permite consultar perfiles de tu alcance.</p>
        </section>
      </main>
    );
  }

  const communities = await prisma.community.findMany({ where: user.role === "SUPERADMIN" ? {} : { id: user.communityId ?? "__no-community__" }, orderBy: { name: "asc" }, select: { id: true, name: true } });
  const canEdit = canEditOwner(user.role);
  const canDelete = canDeleteOwner(user.role);
  const updateWithId = updateOwnerAction.bind(null, id);
  const deleteWithId = deleteOwnerAction.bind(null, id);

  return (
    <main className="min-h-screen bg-background px-5 py-6 sm:px-6 lg:px-8">
      <section className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 rounded-lg border border-foreground/10 bg-white p-6 shadow-soft lg:flex-row lg:items-start lg:justify-between">
          <div>
            <Link href="/dashboard/owners" className="inline-flex items-center gap-2 text-sm font-medium text-foreground/60 hover:text-primary"><ArrowLeft size={16} /> Volver a propietarios</Link>
            <p className="mt-5 text-sm font-semibold uppercase tracking-[0.18em] text-primary">Detalle</p>
            <h1 className="mt-3 text-3xl font-semibold text-foreground sm:text-4xl">{owner.name}</h1>
            <p className="mt-3 text-sm leading-6 text-foreground/65">{owner.email} · {owner.whatsappPhone ?? owner.phone ?? "Sin telefono"}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${owner.ownerStatus === "ACTIVE" ? "bg-primary/10 text-primary" : "bg-foreground/10 text-foreground/60"}`}>{owner.ownerStatus === "ACTIVE" ? "Activo" : "Inactivo"}</span>
            {canDelete && <DeleteOwnerButton action={deleteWithId} />}
          </div>
        </div>

        {query.error === "delete-blocked" && <p className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">No se puede eliminar porque tiene incidencias abiertas o reservas activas.</p>}

        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <section className="rounded-lg border border-foreground/10 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3"><UserRound className="text-primary" size={22} /><h2 className="text-lg font-semibold text-foreground">Datos personales</h2></div>
            <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
              <div><dt className="text-foreground/55">DNI/NIE</dt><dd className="font-medium text-foreground">{owner.dniNie || "No indicado"}</dd></div>
              <div><dt className="text-foreground/55">Idioma</dt><dd className="font-medium text-foreground">{owner.preferredLanguage}</dd></div>
              <div><dt className="text-foreground/55">Tipo</dt><dd className="font-medium text-foreground">{owner.ownerType ?? "-"}</dd></div>
              <div><dt className="text-foreground/55">WhatsApp</dt><dd className="font-medium text-foreground">{owner.allowsWhatsapp ? "Permitido" : "No permitido"}</dd></div>
            </dl>
            {owner.internalNotes && <p className="mt-5 rounded-md bg-background p-4 text-sm leading-6 text-foreground/65">{owner.internalNotes}</p>}
          </section>

          <section className="rounded-lg border border-foreground/10 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3"><Home className="text-primary" size={22} /><h2 className="text-lg font-semibold text-foreground">Comunidad y vivienda</h2></div>
            <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
              <div><dt className="text-foreground/55">Comunidad</dt><dd className="font-medium text-foreground">{owner.community?.name ?? "Sin comunidad"}</dd></div>
              <div><dt className="text-foreground/55">Vivienda</dt><dd className="font-medium text-foreground">{owner.propertyUnit?.label ?? "Sin vivienda"}</dd></div>
              <div><dt className="text-foreground/55">Portal</dt><dd className="font-medium text-foreground">{owner.portal ?? owner.propertyUnit?.portal ?? "-"}</dd></div>
              <div><dt className="text-foreground/55">Planta / puerta</dt><dd className="font-medium text-foreground">{owner.unitFloor ?? owner.propertyUnit?.floor ?? "-"} / {owner.unitDoor ?? owner.propertyUnit?.door ?? "-"}</dd></div>
            </dl>
          </section>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <section className="rounded-lg border border-foreground/10 bg-white p-6 shadow-sm"><div className="flex items-center gap-3"><AlertTriangle className="text-accent" size={21} /><h2 className="font-semibold text-foreground">Incidencias asociadas</h2></div><div className="mt-4 space-y-3 text-sm">{owner.reportedIncidents.length ? owner.reportedIncidents.map((incident) => <div key={incident.id} className="rounded-md bg-background p-3"><p className="font-medium">{incident.title}</p><p className="text-foreground/55">{incident.status}</p></div>) : <p className="text-foreground/60">Sin incidencias.</p>}</div></section>
          <section className="rounded-lg border border-foreground/10 bg-white p-6 shadow-sm"><div className="flex items-center gap-3"><CalendarClock className="text-primary" size={21} /><h2 className="font-semibold text-foreground">Reservas</h2></div><div className="mt-4 space-y-3 text-sm">{owner.reservations.length ? owner.reservations.map((reservation) => <div key={reservation.id} className="rounded-md bg-background p-3"><p className="font-medium">{reservation.title}</p><p className="text-foreground/55">{reservation.status}</p></div>) : <p className="text-foreground/60">Sin reservas.</p>}</div></section>
          <section className="rounded-lg border border-foreground/10 bg-white p-6 shadow-sm"><div className="flex items-center gap-3"><MessageSquareText className="text-primary" size={21} /><h2 className="font-semibold text-foreground">Historial de mensajes</h2></div><div className="mt-4 space-y-3 text-sm">{owner.messageLogs.length ? owner.messageLogs.map((message) => <div key={message.id} className="rounded-md bg-background p-3"><p className="font-medium">{message.subject ?? message.channel}</p><p className="text-foreground/55">{message.body}</p></div>) : <p className="text-foreground/60">Sin mensajes.</p>}</div><div className="mt-5 rounded-md bg-background p-3 text-sm text-foreground/60"><Mail size={16} className="mb-2" /> Cuotas pendientes: sin modelo disponible todavia.</div></section>
        </div>

        {canEdit && <section className="rounded-lg border border-foreground/10 bg-white p-6 shadow-soft"><p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Edicion</p><h2 className="mt-3 text-2xl font-semibold text-foreground">Editar propietario</h2><div className="mt-6"><OwnerForm owner={owner} communities={communities} action={updateWithId} submitLabel="Guardar cambios" /></div></section>}
      </section>
    </main>
  );
}