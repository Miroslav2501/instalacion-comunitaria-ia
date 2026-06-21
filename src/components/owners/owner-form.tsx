import type { Community, PropertyUnit, User } from "@prisma/client";
import { ownerTypeOptions, preferredLanguageOptions } from "@/lib/owner-validation";

type OwnerWithUnit = User & { propertyUnit: PropertyUnit | null };

type OwnerFormProps = {
  action: (formData: FormData) => Promise<void>;
  owner?: OwnerWithUnit;
  communities: Pick<Community, "id" | "name">[];
  submitLabel: string;
};

export function OwnerForm({ action, owner, communities, submitLabel }: OwnerFormProps) {
  const selectedCommunityId = owner?.communityId ?? communities[0]?.id ?? "";
  const selectedUnit = owner?.propertyUnit;

  return (
    <form action={action} className="grid gap-4 md:grid-cols-2">
      <label className="text-sm font-medium text-foreground">
        Nombre completo
        <input name="name" defaultValue={owner?.name ?? ""} required className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2 outline-none focus:border-primary" />
      </label>
      <label className="text-sm font-medium text-foreground">
        DNI/NIE
        <input name="dniNie" defaultValue={owner?.dniNie ?? ""} className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2 outline-none focus:border-primary" />
      </label>
      <label className="text-sm font-medium text-foreground">
        Email
        <input name="email" type="email" defaultValue={owner?.email ?? ""} required className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2 outline-none focus:border-primary" />
      </label>
      <label className="text-sm font-medium text-foreground">
        Telefono WhatsApp
        <input name="whatsappPhone" defaultValue={owner?.whatsappPhone ?? owner?.phone ?? ""} className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2 outline-none focus:border-primary" />
      </label>
      <label className="text-sm font-medium text-foreground">
        Idioma preferido
        <select name="preferredLanguage" defaultValue={owner?.preferredLanguage ?? "ES"} className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2 outline-none focus:border-primary">
          {preferredLanguageOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </label>
      <label className="text-sm font-medium text-foreground">
        Comunidad
        <select name="communityId" defaultValue={selectedCommunityId} required className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2 outline-none focus:border-primary">
          {communities.map((community) => <option key={community.id} value={community.id}>{community.name}</option>)}
        </select>
      </label>
      <label className="text-sm font-medium text-foreground">
        Vivienda / unidad
        <input name="propertyUnitLabel" defaultValue={selectedUnit?.label ?? ""} required className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2 outline-none focus:border-primary" />
      </label>
      <label className="text-sm font-medium text-foreground">
        Portal
        <input name="portal" defaultValue={owner?.portal ?? selectedUnit?.portal ?? ""} className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2 outline-none focus:border-primary" />
      </label>
      <label className="text-sm font-medium text-foreground">
        Planta
        <input name="unitFloor" defaultValue={owner?.unitFloor ?? selectedUnit?.floor ?? ""} className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2 outline-none focus:border-primary" />
      </label>
      <label className="text-sm font-medium text-foreground">
        Puerta
        <input name="unitDoor" defaultValue={owner?.unitDoor ?? selectedUnit?.door ?? ""} className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2 outline-none focus:border-primary" />
      </label>
      <label className="text-sm font-medium text-foreground">
        Tipo
        <select name="ownerType" defaultValue={owner?.ownerType ?? "OWNER"} className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2 outline-none focus:border-primary">
          {ownerTypeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </label>
      <label className="text-sm font-medium text-foreground">
        Estado
        <select name="ownerStatus" defaultValue={owner?.ownerStatus ?? "ACTIVE"} className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2 outline-none focus:border-primary">
          <option value="ACTIVE">Activo</option>
          <option value="INACTIVE">Inactivo</option>
        </select>
      </label>
      <label className="inline-flex items-center gap-2 rounded-md border border-foreground/10 bg-background px-3 py-2 text-sm text-foreground md:col-span-2">
        <input name="allowsWhatsapp" type="checkbox" defaultChecked={owner?.allowsWhatsapp ?? true} />
        Permite WhatsApp
      </label>
      <label className="text-sm font-medium text-foreground md:col-span-2">
        Notas internas
        <textarea name="internalNotes" defaultValue={owner?.internalNotes ?? ""} rows={4} className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2 outline-none focus:border-primary" />
      </label>
      <div className="md:col-span-2">
        <button className="rounded-md bg-foreground px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary">{submitLabel}</button>
      </div>
    </form>
  );
}