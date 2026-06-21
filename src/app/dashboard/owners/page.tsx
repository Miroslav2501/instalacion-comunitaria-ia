import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, Plus, Search, UsersRound } from "lucide-react";
import { OwnerType, PreferredLanguage, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { canAccessOwners, canCreateOwner, ownerScopeWhere } from "@/lib/owner-access";
import { ownerTypeOptions, preferredLanguageOptions } from "@/lib/owner-validation";
import { OwnerForm } from "@/components/owners/owner-form";
import { createOwnerAction } from "./actions";

const pageSize = 8;

type OwnersPageProps = {
  searchParams: Promise<{ search?: string; communityId?: string; ownerType?: string; language?: string; page?: string; error?: string }>;
};

function buildHref(params: Record<string, string | number | undefined>) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => { if (value) searchParams.set(key, String(value)); });
  return `/dashboard/owners?${searchParams.toString()}`;
}

export default async function OwnersPage({ searchParams }: OwnersPageProps) {
  const user = await requireUser();
  if (!canAccessOwners(user.role)) {
    return (
      <main className="min-h-screen bg-background px-6 py-8">
        <section className="mx-auto max-w-4xl rounded-lg border border-foreground/10 bg-white p-8 shadow-soft">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Sin acceso</p>
          <h1 className="mt-4 text-3xl font-semibold text-foreground">Propietarios</h1>
          <p className="mt-3 text-sm text-foreground/65">Tu rol no tiene acceso al modulo de propietarios.</p>
        </section>
      </main>
    );
  }

  const params = await searchParams;
  const search = params.search?.trim() ?? "";
  const communityId = params.communityId?.trim() ?? "";
  const ownerType = Object.values(OwnerType).includes(params.ownerType as OwnerType) ? (params.ownerType as OwnerType) : undefined;
  const language = Object.values(PreferredLanguage).includes(params.language as PreferredLanguage) ? (params.language as PreferredLanguage) : undefined;
  const page = Math.max(Number(params.page ?? 1), 1);
  const canCreate = canCreateOwner(user.role);

  const communities = await prisma.community.findMany({ where: user.role === "SUPERADMIN" ? {} : { id: user.communityId ?? "__no-community__" }, orderBy: { name: "asc" }, select: { id: true, name: true } });

  const where: Prisma.UserWhereInput = {
    ...ownerScopeWhere(user),
    ownerType: { not: null },
    ...(communityId ? { communityId } : {}),
    ...(ownerType ? { ownerType } : {}),
    ...(language ? { preferredLanguage: language } : {}),
    ...(search ? { OR: [
      { name: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
      { whatsappPhone: { contains: search, mode: "insensitive" } },
      { phone: { contains: search, mode: "insensitive" } },
      { propertyUnit: { label: { contains: search, mode: "insensitive" } } }
    ] } : {})
  };

  const [owners, total] = await Promise.all([
    prisma.user.findMany({ where, include: { community: true, propertyUnit: true }, orderBy: { name: "asc" }, skip: (page - 1) * pageSize, take: pageSize }),
    prisma.user.count({ where })
  ]);
  const totalPages = Math.max(Math.ceil(total / pageSize), 1);

  return (
    <main className="min-h-screen bg-background px-5 py-6 sm:px-6 lg:px-8">
      <section className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 rounded-lg border border-foreground/10 bg-white p-6 shadow-soft lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-medium text-foreground/60 hover:text-primary"><ArrowLeft size={16} /> Volver al dashboard</Link>
            <p className="mt-5 text-sm font-semibold uppercase tracking-[0.18em] text-primary">Propietarios y viviendas</p>
            <h1 className="mt-3 text-3xl font-semibold text-foreground sm:text-4xl">Gestion de propietarios</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-foreground/65">Busca propietarios, inquilinos, presidentes y vocales por comunidad, vivienda o idioma.</p>
          </div>
          {canCreate && <a href="#new-owner" className="inline-flex w-fit items-center gap-2 rounded-md bg-foreground px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary"><Plus size={16} /> Nuevo propietario</a>}
        </div>

        <form className="grid gap-3 rounded-lg border border-foreground/10 bg-white p-4 shadow-sm lg:grid-cols-[1fr_220px_180px_160px_auto]" action="/dashboard/owners">
          <label className="relative block"><Search className="absolute left-3 top-3 text-foreground/40" size={17} /><input name="search" defaultValue={search} placeholder="Nombre, telefono, email o vivienda" className="w-full rounded-md border border-foreground/15 py-2 pl-10 pr-3 text-sm outline-none focus:border-primary" /></label>
          <select name="communityId" defaultValue={communityId} className="rounded-md border border-foreground/15 px-3 py-2 text-sm outline-none focus:border-primary"><option value="">Todas las comunidades</option>{communities.map((community) => <option key={community.id} value={community.id}>{community.name}</option>)}</select>
          <select name="ownerType" defaultValue={ownerType ?? ""} className="rounded-md border border-foreground/15 px-3 py-2 text-sm outline-none focus:border-primary"><option value="">Todos los roles</option>{ownerTypeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
          <select name="language" defaultValue={language ?? ""} className="rounded-md border border-foreground/15 px-3 py-2 text-sm outline-none focus:border-primary"><option value="">Todos los idiomas</option>{preferredLanguageOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
          <button className="rounded-md bg-foreground px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary">Aplicar</button>
        </form>

        {params.error && <p className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">No se pudo completar la accion solicitada.</p>}

        <div className="grid gap-4 lg:grid-cols-2">
          {owners.map((owner) => (
            <Link key={owner.id} href={`/dashboard/owners/${owner.id}`} className="rounded-lg border border-foreground/10 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-soft">
              <div className="flex items-start justify-between gap-4">
                <div><p className="text-lg font-semibold text-foreground">{owner.name}</p><p className="mt-1 text-sm text-foreground/60">{owner.email} · {owner.whatsappPhone ?? owner.phone ?? "Sin telefono"}</p></div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${owner.ownerStatus === "ACTIVE" ? "bg-primary/10 text-primary" : "bg-foreground/10 text-foreground/60"}`}>{owner.ownerStatus === "ACTIVE" ? "Activo" : "Inactivo"}</span>
              </div>
              <div className="mt-5 grid gap-3 text-sm sm:grid-cols-3">
                <div className="rounded-md bg-background p-3"><p className="font-semibold">{owner.community?.name ?? "Sin comunidad"}</p><p className="text-foreground/55">Comunidad</p></div>
                <div className="rounded-md bg-background p-3"><p className="font-semibold">{owner.propertyUnit?.label ?? "Sin vivienda"}</p><p className="text-foreground/55">Vivienda</p></div>
                <div className="rounded-md bg-background p-3"><p className="font-semibold">{owner.ownerType ?? "-"}</p><p className="text-foreground/55">Tipo</p></div>
              </div>
            </Link>
          ))}
        </div>

        {owners.length === 0 && <div className="rounded-lg border border-foreground/10 bg-white p-10 text-center shadow-sm"><UsersRound className="mx-auto text-primary" size={34} /><h2 className="mt-4 text-lg font-semibold text-foreground">No hay propietarios</h2><p className="mt-2 text-sm text-foreground/60">Ajusta los filtros o crea el primero.</p></div>}

        <div className="flex items-center justify-between rounded-lg border border-foreground/10 bg-white p-4 text-sm text-foreground/65">
          <span>Pagina {page} de {totalPages}. {total} resultados.</span>
          <div className="flex gap-2"><Link aria-disabled={page <= 1} href={buildHref({ search, communityId, ownerType, language, page: Math.max(page - 1, 1) })} className="inline-flex items-center gap-1 rounded-md border border-foreground/10 px-3 py-2 aria-disabled:pointer-events-none aria-disabled:opacity-40"><ChevronLeft size={16} /> Anterior</Link><Link aria-disabled={page >= totalPages} href={buildHref({ search, communityId, ownerType, language, page: Math.min(page + 1, totalPages) })} className="inline-flex items-center gap-1 rounded-md border border-foreground/10 px-3 py-2 aria-disabled:pointer-events-none aria-disabled:opacity-40">Siguiente <ChevronRight size={16} /></Link></div>
        </div>

        {canCreate && <section id="new-owner" className="rounded-lg border border-foreground/10 bg-white p-6 shadow-soft"><p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Alta</p><h2 className="mt-3 text-2xl font-semibold text-foreground">Crear propietario</h2><div className="mt-6"><OwnerForm action={createOwnerAction} communities={communities} submitLabel="Crear propietario" /></div></section>}
      </section>
    </main>
  );
}