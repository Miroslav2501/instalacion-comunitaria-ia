import type { Community, Incident, PropertyUnit, Provider, User } from "@prisma/client";
import { categoryOptions, urgencyOptions, workflowStatusOptions } from "@/lib/incident-utils";
import { IncidentPhotoInput } from "@/components/incidents/incident-photo-input";

type IncidentWithPhotos = Incident & { photos?: { url: string }[] };
export function IncidentForm({ action, incident, communities, reporters, units, providers, submitLabel }: { action: (formData: FormData) => Promise<void>; incident?: IncidentWithPhotos; communities: Pick<Community,"id"|"name">[]; reporters: Pick<User,"id"|"name"|"email">[]; units: Pick<PropertyUnit,"id"|"label">[]; providers: Pick<Provider,"id"|"name">[]; submitLabel: string }) {
  return <form action={action} className="grid gap-4 md:grid-cols-2">
    <label className="text-sm font-medium">Comunidad<select name="communityId" defaultValue={incident?.communityId ?? communities[0]?.id ?? ""} required className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2">{communities.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
    <label className="text-sm font-medium">Propietario / usuario<select name="reporterId" defaultValue={incident?.reporterId ?? reporters[0]?.id ?? ""} required className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2">{reporters.map(r=><option key={r.id} value={r.id}>{r.name} · {r.email}</option>)}</select></label>
    <label className="text-sm font-medium">Vivienda / unidad<select name="propertyUnitId" defaultValue={incident?.propertyUnitId ?? ""} className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2"><option value="">Sin unidad</option>{units.map(u=><option key={u.id} value={u.id}>{u.label}</option>)}</select></label>
    <label className="text-sm font-medium">Proveedor asignado<select name="providerId" defaultValue={incident?.providerId ?? ""} className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2"><option value="">Sin proveedor</option>{providers.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    <label className="text-sm font-medium">Categoria<select name="category" defaultValue={incident?.category ?? "OTHER"} className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2">{categoryOptions.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
    <label className="text-sm font-medium">Urgencia<select name="urgency" defaultValue={incident?.urgency ?? "MEDIUM"} className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2">{urgencyOptions.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
    <label className="text-sm font-medium">Estado<select name="workflowStatus" defaultValue={incident?.workflowStatus ?? "NEW"} className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2">{workflowStatusOptions.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
    <label className="text-sm font-medium">Coste estimado<input name="estimatedCost" type="number" step="0.01" defaultValue={incident?.estimatedCost?.toString() ?? ""} className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2" /></label>
    <label className="text-sm font-medium md:col-span-2">Descripcion<textarea name="description" required rows={4} defaultValue={incident?.description ?? ""} className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2" /></label>
    <IncidentPhotoInput />
    <label className="text-sm font-medium md:col-span-2">Notas internas<textarea name="internalNotes" rows={3} defaultValue={incident?.internalNotes ?? ""} className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2" /></label>
    <div className="md:col-span-2"><button className="rounded-md bg-foreground px-4 py-2 text-sm font-semibold text-white hover:bg-primary">{submitLabel}</button></div>
  </form>;
}
