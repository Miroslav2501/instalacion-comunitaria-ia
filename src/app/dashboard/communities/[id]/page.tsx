import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft, Bell, Building2, CalendarClock, FileText, Siren, UsersRound } from "lucide-react";
import { IncidentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { canDeleteCommunity, canEditCommunity, canReadCommunity } from "@/lib/community-access";
import { CommunityForm } from "@/components/communities/community-form";
import { DeleteCommunityButton } from "@/components/communities/delete-community-button";
import { StatCard } from "@/components/ui/stat-card";
import { deleteCommunityAction, updateCommunityAction } from "../actions";

type CommunityDetailPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
};

export default async function CommunityDetailPage({ params, searchParams }: CommunityDetailPageProps) {
  const user = await requireUser();
  const { id } = await params;
  const query = await searchParams;

  if (!canReadCommunity(user, id)) {
    return (
      <main className="min-h-screen bg-background px-6 py-8">
        <section className="mx-auto max-w-4xl rounded-lg border border-foreground/10 bg-white p-8 shadow-soft">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Sin acceso</p>
          <h1 className="mt-4 text-3xl font-semibold text-foreground">Comunidad no disponible</h1>
          <p className="mt-3 text-sm leading-6 text-foreground/65">Tu rol solo permite consultar comunidades asociadas a tu cuenta.</p>
          <Link href="/dashboard/communities" className="mt-6 inline-flex rounded-md bg-foreground px-4 py-2 text-sm font-semibold text-white">Volver</Link>
        </section>
      </main>
    );
  }

  const community = await prisma.community.findUnique({
    where: { id },
    include: {
      _count: {
        select: {
          users: { where: { role: "OWNER" } },
          documents: true,
          reservations: true
        }
      }
    }
  });

  if (!community) {
    notFound();
  }

  const [openIncidents, urgentIncidents] = await Promise.all([
    prisma.incident.count({
      where: { communityId: id, status: { in: [IncidentStatus.OPEN, IncidentStatus.IN_PROGRESS] } }
    }),
    prisma.incident.count({
      where: { communityId: id, priority: "URGENT", status: { in: [IncidentStatus.OPEN, IncidentStatus.IN_PROGRESS] } }
    })
  ]);

  const canEdit = canEditCommunity(user.role);
  const canDelete = canDeleteCommunity(user.role);
  const updateWithId = updateCommunityAction.bind(null, id);
  const deleteWithId = deleteCommunityAction.bind(null, id);

  return (
    <main className="min-h-screen bg-background px-5 py-6 sm:px-6 lg:px-8">
      <section className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 rounded-lg border border-foreground/10 bg-white p-6 shadow-soft lg:flex-row lg:items-start lg:justify-between">
          <div>
            <Link href="/dashboard/communities" className="inline-flex items-center gap-2 text-sm font-medium text-foreground/60 hover:text-primary">
              <ArrowLeft size={16} /> Volver a comunidades
            </Link>
            <p className="mt-5 text-sm font-semibold uppercase tracking-[0.18em] text-primary">Detalle</p>
            <h1 className="mt-3 text-3xl font-semibold text-foreground sm:text-4xl">{community.name}</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-foreground/65">{community.address}, {community.postalCode} {community.city}. {community.island}.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${community.status === "ACTIVE" ? "bg-primary/10 text-primary" : "bg-foreground/10 text-foreground/60"}`}>
              {community.status === "ACTIVE" ? "Activa" : "Inactiva"}
            </span>
            {canDelete && <DeleteCommunityButton action={deleteWithId} />}
          </div>
        </div>

        {query.error === "delete-blocked" && (
          <p className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">No se puede eliminar esta comunidad porque tiene propietarios o incidencias asociadas.</p>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <StatCard title="Propietarios" value={community._count.users} icon={UsersRound} tone="primary" />
          <StatCard title="Incidencias abiertas" value={openIncidents} icon={AlertTriangle} tone="accent" />
          <StatCard title="Incidencias urgentes" value={urgentIncidents} icon={Siren} tone="warning" />
          <StatCard title="Documentos" value={community._count.documents} icon={FileText} tone="neutral" />
          <StatCard title="Reservas" value={community._count.reservations} icon={CalendarClock} tone="primary" />
        </div>

        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <section className="rounded-lg border border-foreground/10 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <Building2 className="text-primary" size={22} />
              <h2 className="text-lg font-semibold text-foreground">Informacion general</h2>
            </div>
            <dl className="mt-5 grid gap-4 text-sm">
              <div><dt className="text-foreground/55">Administrador</dt><dd className="font-medium text-foreground">{community.administratorName || "Sin asignar"}</dd></div>
              <div><dt className="text-foreground/55">Telefono</dt><dd className="font-medium text-foreground">{community.administratorPhone || "No indicado"}</dd></div>
              <div><dt className="text-foreground/55">Email</dt><dd className="font-medium text-foreground">{community.administratorEmail || "No indicado"}</dd></div>
              <div><dt className="text-foreground/55">Viviendas</dt><dd className="font-medium text-foreground">{community.housingUnits}</dd></div>
              <div><dt className="text-foreground/55">Locales</dt><dd className="font-medium text-foreground">{community.commercialUnits}</dd></div>
              <div><dt className="text-foreground/55">Idiomas activos</dt><dd className="font-medium text-foreground">{community.activeLanguages.join(", ")}</dd></div>
            </dl>
          </section>

          <section className="rounded-lg border border-foreground/10 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <Bell className="text-primary" size={22} />
              <h2 className="text-lg font-semibold text-foreground">Resumen operativo</h2>
            </div>
            <p className="mt-4 text-sm leading-6 text-foreground/65">Dashboard especifico de esta comunidad con propietarios, incidencias, documentos y reservas. Las proximas secciones del SaaS podran enlazar desde estas metricas.</p>
          </section>
        </div>

        {canEdit && (
          <section className="rounded-lg border border-foreground/10 bg-white p-6 shadow-soft">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Edicion</p>
            <h2 className="mt-3 text-2xl font-semibold text-foreground">Editar comunidad</h2>
            <div className="mt-6">
              <CommunityForm community={community} action={updateWithId} submitLabel="Guardar cambios" />
            </div>
          </section>
        )}
      </section>
    </main>
  );
}