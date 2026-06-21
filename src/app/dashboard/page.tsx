import type { ComponentType } from "react";
import { IncidentStatus } from "@prisma/client";
import Link from "next/link";
import {
  AlertTriangle,
  Bell,
  Building2,
  CalendarClock,
  FileText,
  Home,
  LogOut,
  ShieldCheck,
  Siren,
  UsersRound
} from "lucide-react";
import { requireUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { logoutAction } from "@/app/login/actions";

const openIncidentStatuses: IncidentStatus[] = [IncidentStatus.OPEN, IncidentStatus.IN_PROGRESS];

type DashboardCard = {
  title: string;
  value: number;
  description: string;
  icon: ComponentType<{ size?: number; className?: string }>;
  tone: "primary" | "accent" | "warning" | "neutral";
};

function formatNumber(value: number) {
  return new Intl.NumberFormat("es-ES").format(value);
}

function StatCard({ title, value, description, icon: Icon, tone }: DashboardCard) {
  const toneClassNames = {
    primary: "bg-primary/10 text-primary",
    accent: "bg-accent/10 text-accent",
    warning: "bg-amber-100 text-amber-700",
    neutral: "bg-muted text-foreground"
  }[tone];

  return (
    <article className="rounded-lg border border-foreground/10 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-soft">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-foreground/60">{title}</p>
          <p className="mt-3 text-3xl font-semibold tracking-normal text-foreground">
            {formatNumber(value)}
          </p>
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-md ${toneClassNames}`}>
          <Icon size={21} />
        </div>
      </div>
      <p className="mt-4 text-sm leading-6 text-foreground/60">{description}</p>
    </article>
  );
}

export default async function DashboardPage() {
  const user = await requireUser();
  const canManageUsers = hasPermission(user.role, "users:manage");
  const canManageSystem = hasPermission(user.role, "system:manage");
  const isSuperadmin = user.role === "SUPERADMIN";
  const scopedCommunityId = isSuperadmin ? undefined : user.communityId ?? "__no-community__";

  const [
    communities,
    owners,
    openIncidents,
    urgentIncidents,
    upcomingReservations,
    documents,
    sentNotices
  ] = await Promise.all([
    prisma.community.count({
      where: scopedCommunityId ? { id: scopedCommunityId } : undefined
    }),
    prisma.user.count({
      where: {
        role: "OWNER",
        ...(scopedCommunityId ? { communityId: scopedCommunityId } : {})
      }
    }),
    prisma.incident.count({
      where: {
        status: { in: openIncidentStatuses },
        ...(scopedCommunityId ? { communityId: scopedCommunityId } : {})
      }
    }),
    prisma.incident.count({
      where: {
        priority: "URGENT",
        status: { in: openIncidentStatuses },
        ...(scopedCommunityId ? { communityId: scopedCommunityId } : {})
      }
    }),
    prisma.reservation.count({
      where: {
        startsAt: { gte: new Date() },
        ...(scopedCommunityId ? { communityId: scopedCommunityId } : {})
      }
    }),
    prisma.document.count({
      where: scopedCommunityId ? { communityId: scopedCommunityId } : undefined
    }),
    prisma.notice.count({
      where: {
        publishedAt: { not: null },
        ...(scopedCommunityId ? { communityId: scopedCommunityId } : {})
      }
    })
  ]);

  const cards: DashboardCard[] = [
    {
      title: "Comunidades",
      value: communities,
      description: isSuperadmin ? "Comunidades registradas en la plataforma." : "Comunidad asociada a tu cuenta.",
      icon: Building2,
      tone: "primary"
    },
    {
      title: "Propietarios",
      value: owners,
      description: "Usuarios con rol de propietario en el alcance actual.",
      icon: UsersRound,
      tone: "neutral"
    },
    {
      title: "Incidencias abiertas",
      value: openIncidents,
      description: "Incidencias pendientes o en curso que requieren seguimiento.",
      icon: AlertTriangle,
      tone: "accent"
    },
    {
      title: "Incidencias urgentes",
      value: urgentIncidents,
      description: "Casos marcados como urgentes y todavia no cerrados.",
      icon: Siren,
      tone: "warning"
    },
    {
      title: "Reservas proximas",
      value: upcomingReservations,
      description: "Reservas futuras de zonas o recursos comunitarios.",
      icon: CalendarClock,
      tone: "primary"
    },
    {
      title: "Documentos",
      value: documents,
      description: "Actas, contratos y archivos disponibles para consulta.",
      icon: FileText,
      tone: "neutral"
    },
    {
      title: "Avisos enviados",
      value: sentNotices,
      description: "Comunicaciones publicadas para la comunidad.",
      icon: Bell,
      tone: "accent"
    }
  ];

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col px-5 py-5 sm:px-6 lg:px-8">
        <nav className="flex items-center justify-between gap-4">
          <Link href="/" className="text-xl font-semibold tracking-normal text-foreground">
            Comunidad Facil IA
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-foreground/15 bg-white text-foreground transition hover:border-primary hover:text-primary"
              aria-label="Volver al inicio"
            >
              <Home size={18} />
            </Link>
            <form action={logoutAction}>
              <button
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-foreground/15 bg-white text-foreground transition hover:border-primary hover:text-primary"
                aria-label="Cerrar sesion"
              >
                <LogOut size={18} />
              </button>
            </form>
          </div>
        </nav>

        <section className="py-8 sm:py-10">
          <div className="flex flex-col gap-5 rounded-lg border border-foreground/10 bg-white p-6 shadow-soft lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Dashboard</p>
              <h1 className="mt-3 text-3xl font-semibold tracking-normal text-foreground sm:text-4xl">
                Panel principal
              </h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-foreground/65">
                Vista general de comunidades, propietarios, incidencias, reservas, documentos y avisos.
                Sesion iniciada como {user.name ?? user.email} con rol {user.role}.
              </p>
            </div>
            {canManageUsers && (
              <Link
                href="/dashboard/admin"
                className="inline-flex w-fit rounded-md bg-foreground px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary"
              >
                Abrir administracion
              </Link>
            )}
            <Link
              href="/dashboard/communities"
              className="inline-flex w-fit rounded-md border border-foreground/15 bg-white px-4 py-2 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary"
            >
              Gestionar comunidades
            </Link>
            <Link
              href="/dashboard/owners"
              className="inline-flex w-fit rounded-md border border-foreground/15 bg-white px-4 py-2 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary"
            >
              Gestionar propietarios
            </Link>
            <Link
              href="/dashboard/incidents"
              className="inline-flex w-fit rounded-md border border-foreground/15 bg-white px-4 py-2 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary"
            >
              Gestionar incidencias
            </Link>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((card) => (
              <StatCard key={card.title} {...card} />
            ))}
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
            <section className="rounded-lg border border-foreground/10 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <ShieldCheck className="text-primary" size={20} />
                <h2 className="font-semibold text-foreground">Permisos activos</h2>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 text-sm">
                <span className="rounded-full bg-muted px-3 py-1 text-foreground">dashboard:view</span>
                {canManageUsers && <span className="rounded-full bg-muted px-3 py-1 text-foreground">users:manage</span>}
                {canManageSystem && <span className="rounded-full bg-muted px-3 py-1 text-foreground">system:manage</span>}
              </div>
            </section>

            <section className="rounded-lg border border-foreground/10 bg-white p-6 shadow-sm">
              <h2 className="font-semibold text-foreground">Alcance de datos</h2>
              <p className="mt-3 text-sm leading-6 text-foreground/65">
                {isSuperadmin
                  ? "Estas viendo datos globales de toda la plataforma."
                  : "Estas viendo datos filtrados por la comunidad asociada a tu usuario."}
              </p>
            </section>
          </div>
        </section>
      </div>
    </main>
  );
}



