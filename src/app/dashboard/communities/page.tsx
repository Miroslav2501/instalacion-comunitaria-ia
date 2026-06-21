import Link from "next/link";
import { ArrowLeft, Building2, ChevronLeft, ChevronRight, Plus, Search } from "lucide-react";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { canAccessCommunities, canCreateCommunity, communityScopeWhere } from "@/lib/community-access";
import { canaryIslands } from "@/lib/community-validation";
import { CommunityForm } from "@/components/communities/community-form";
import { createCommunityAction } from "./actions";

const pageSize = 8;

type CommunitiesPageProps = {
  searchParams: Promise<{
    search?: string;
    island?: string;
    sort?: string;
    page?: string;
    error?: string;
  }>;
};

function buildHref(params: Record<string, string | number | undefined>) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) searchParams.set(key, String(value));
  });
  return `/dashboard/communities?${searchParams.toString()}`;
}

export default async function CommunitiesPage({ searchParams }: CommunitiesPageProps) {
  const user = await requireUser();
  if (!canAccessCommunities(user.role)) {
    return (
      <main className="min-h-screen bg-background px-6 py-8">
        <section className="mx-auto max-w-4xl rounded-lg border border-foreground/10 bg-white p-8 shadow-soft">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Sin acceso</p>
          <h1 className="mt-4 text-3xl font-semibold text-foreground">Comunidades</h1>
          <p className="mt-3 text-sm leading-6 text-foreground/65">Tu rol no tiene acceso al modulo de comunidades.</p>
          <Link href="/dashboard" className="mt-6 inline-flex rounded-md bg-foreground px-4 py-2 text-sm font-semibold text-white">Volver</Link>
        </section>
      </main>
    );
  }

  const params = await searchParams;
  const search = params.search?.trim() ?? "";
  const island = params.island?.trim() ?? "";
  const sort = params.sort === "desc" ? "desc" : "asc";
  const page = Math.max(Number(params.page ?? 1), 1);
  const canCreate = canCreateCommunity(user.role);

  const where: Prisma.CommunityWhereInput = {
    ...communityScopeWhere(user),
    ...(search ? { name: { contains: search, mode: "insensitive" } } : {}),
    ...(island ? { island } : {})
  };

  const [communities, total] = await Promise.all([
    prisma.community.findMany({
      where,
      orderBy: { name: sort },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        _count: {
          select: {
            users: { where: { role: "OWNER" } },
            incidents: true,
            documents: true,
            reservations: true
          }
        }
      }
    }),
    prisma.community.count({ where })
  ]);

  const totalPages = Math.max(Math.ceil(total / pageSize), 1);

  return (
    <main className="min-h-screen bg-background px-5 py-6 sm:px-6 lg:px-8">
      <section className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 rounded-lg border border-foreground/10 bg-white p-6 shadow-soft lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-medium text-foreground/60 hover:text-primary">
              <ArrowLeft size={16} /> Volver al dashboard
            </Link>
            <p className="mt-5 text-sm font-semibold uppercase tracking-[0.18em] text-primary">Comunidades</p>
            <h1 className="mt-3 text-3xl font-semibold text-foreground sm:text-4xl">Gestion de edificios</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-foreground/65">Busca, filtra y administra comunidades de propietarios.</p>
          </div>
          {canCreate && <a href="#new-community" className="inline-flex w-fit items-center gap-2 rounded-md bg-foreground px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary"><Plus size={16} /> Nueva comunidad</a>}
        </div>

        <form className="grid gap-3 rounded-lg border border-foreground/10 bg-white p-4 shadow-sm md:grid-cols-[1fr_220px_180px_auto]" action="/dashboard/communities">
          <label className="relative block">
            <Search className="absolute left-3 top-3 text-foreground/40" size={17} />
            <input name="search" defaultValue={search} placeholder="Buscar por nombre" className="w-full rounded-md border border-foreground/15 py-2 pl-10 pr-3 text-sm outline-none focus:border-primary" />
          </label>
          <select name="island" defaultValue={island} className="rounded-md border border-foreground/15 px-3 py-2 text-sm outline-none focus:border-primary">
            <option value="">Todas las islas</option>
            {canaryIslands.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
          <select name="sort" defaultValue={sort} className="rounded-md border border-foreground/15 px-3 py-2 text-sm outline-none focus:border-primary">
            <option value="asc">Nombre A-Z</option>
            <option value="desc">Nombre Z-A</option>
          </select>
          <button className="rounded-md bg-foreground px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary">Aplicar</button>
        </form>

        {params.error && <p className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">No se pudo completar la accion solicitada.</p>}

        <div className="grid gap-4 lg:grid-cols-2">
          {communities.map((community) => (
            <Link key={community.id} href={`/dashboard/communities/${community.id}`} className="rounded-lg border border-foreground/10 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-soft">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-lg font-semibold text-foreground">{community.name}</p>
                  <p className="mt-1 text-sm text-foreground/60">{community.address}, {community.city}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${community.status === "ACTIVE" ? "bg-primary/10 text-primary" : "bg-foreground/10 text-foreground/60"}`}>
                  {community.status === "ACTIVE" ? "Activa" : "Inactiva"}
                </span>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                <div className="rounded-md bg-background p-3"><p className="font-semibold">{community._count.users}</p><p className="text-foreground/55">Propietarios</p></div>
                <div className="rounded-md bg-background p-3"><p className="font-semibold">{community._count.incidents}</p><p className="text-foreground/55">Incidencias</p></div>
                <div className="rounded-md bg-background p-3"><p className="font-semibold">{community._count.documents}</p><p className="text-foreground/55">Docs</p></div>
                <div className="rounded-md bg-background p-3"><p className="font-semibold">{community._count.reservations}</p><p className="text-foreground/55">Reservas</p></div>
              </div>
            </Link>
          ))}
        </div>

        {communities.length === 0 && (
          <div className="rounded-lg border border-foreground/10 bg-white p-10 text-center shadow-sm">
            <Building2 className="mx-auto text-primary" size={34} />
            <h2 className="mt-4 text-lg font-semibold text-foreground">No hay comunidades</h2>
            <p className="mt-2 text-sm text-foreground/60">Ajusta los filtros o crea la primera comunidad.</p>
          </div>
        )}

        <div className="flex items-center justify-between rounded-lg border border-foreground/10 bg-white p-4 text-sm text-foreground/65">
          <span>Pagina {page} de {totalPages}. {total} resultados.</span>
          <div className="flex gap-2">
            <Link aria-disabled={page <= 1} href={buildHref({ search, island, sort, page: Math.max(page - 1, 1) })} className="inline-flex items-center gap-1 rounded-md border border-foreground/10 px-3 py-2 aria-disabled:pointer-events-none aria-disabled:opacity-40"><ChevronLeft size={16} /> Anterior</Link>
            <Link aria-disabled={page >= totalPages} href={buildHref({ search, island, sort, page: Math.min(page + 1, totalPages) })} className="inline-flex items-center gap-1 rounded-md border border-foreground/10 px-3 py-2 aria-disabled:pointer-events-none aria-disabled:opacity-40">Siguiente <ChevronRight size={16} /></Link>
          </div>
        </div>

        {canCreate && (
          <section id="new-community" className="rounded-lg border border-foreground/10 bg-white p-6 shadow-soft">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Alta</p>
            <h2 className="mt-3 text-2xl font-semibold text-foreground">Crear comunidad</h2>
            <div className="mt-6">
              <CommunityForm action={createCommunityAction} submitLabel="Crear comunidad" />
            </div>
          </section>
        )}
      </section>
    </main>
  );
}