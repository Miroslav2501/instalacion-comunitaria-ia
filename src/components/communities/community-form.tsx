import type { Community, CommunityStatus } from "@prisma/client";
import { canaryIslands, languageOptions } from "@/lib/community-validation";

type CommunityFormProps = {
  action: (formData: FormData) => Promise<void>;
  community?: Community;
  submitLabel: string;
};

export function CommunityForm({ action, community, submitLabel }: CommunityFormProps) {
  const activeLanguages = community?.activeLanguages ?? ["es"];
  const status: CommunityStatus = community?.status ?? "ACTIVE";

  return (
    <form action={action} className="grid gap-4 md:grid-cols-2">
      <label className="text-sm font-medium text-foreground">
        Nombre de la comunidad
        <input name="name" defaultValue={community?.name} required className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2 outline-none focus:border-primary" />
      </label>
      <label className="text-sm font-medium text-foreground">
        Direccion
        <input name="address" defaultValue={community?.address} required className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2 outline-none focus:border-primary" />
      </label>
      <label className="text-sm font-medium text-foreground">
        Codigo postal
        <input name="postalCode" defaultValue={community?.postalCode} required className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2 outline-none focus:border-primary" />
      </label>
      <label className="text-sm font-medium text-foreground">
        Municipio
        <input name="city" defaultValue={community?.city} required className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2 outline-none focus:border-primary" />
        <input type="hidden" name="municipality" value={community?.municipality ?? community?.city ?? ""} />
      </label>
      <label className="text-sm font-medium text-foreground">
        Isla
        <select name="island" defaultValue={community?.island ?? "Gran Canaria"} required className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2 outline-none focus:border-primary">
          {canaryIslands.map((island) => <option key={island} value={island}>{island}</option>)}
        </select>
      </label>
      <label className="text-sm font-medium text-foreground">
        Estado
        <select name="status" defaultValue={status} className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2 outline-none focus:border-primary">
          <option value="ACTIVE">Activa</option>
          <option value="INACTIVE">Inactiva</option>
        </select>
      </label>
      <label className="text-sm font-medium text-foreground">
        Numero de viviendas
        <input name="housingUnits" type="number" min="0" defaultValue={community?.housingUnits ?? 0} required className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2 outline-none focus:border-primary" />
      </label>
      <label className="text-sm font-medium text-foreground">
        Numero de locales
        <input name="commercialUnits" type="number" min="0" defaultValue={community?.commercialUnits ?? 0} required className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2 outline-none focus:border-primary" />
      </label>
      <label className="text-sm font-medium text-foreground">
        Nombre del administrador
        <input name="administratorName" defaultValue={community?.administratorName ?? ""} className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2 outline-none focus:border-primary" />
      </label>
      <label className="text-sm font-medium text-foreground">
        Telefono
        <input name="administratorPhone" defaultValue={community?.administratorPhone ?? ""} className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2 outline-none focus:border-primary" />
      </label>
      <label className="text-sm font-medium text-foreground md:col-span-2">
        Email
        <input name="administratorEmail" type="email" defaultValue={community?.administratorEmail ?? ""} className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2 outline-none focus:border-primary" />
      </label>
      <fieldset className="md:col-span-2">
        <legend className="text-sm font-medium text-foreground">Idiomas activos</legend>
        <div className="mt-2 flex flex-wrap gap-3">
          {languageOptions.map((language) => (
            <label key={language.value} className="inline-flex items-center gap-2 rounded-md border border-foreground/10 bg-background px-3 py-2 text-sm text-foreground">
              <input type="checkbox" name="activeLanguages" value={language.value} defaultChecked={activeLanguages.includes(language.value)} />
              {language.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="md:col-span-2">
        <button className="rounded-md bg-foreground px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary">
          {submitLabel}
        </button>
      </div>
    </form>
  );
}