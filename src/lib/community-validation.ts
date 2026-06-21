import { CommunityStatus } from "@prisma/client";

export const canaryIslands = [
  "Gran Canaria",
  "Tenerife",
  "Lanzarote",
  "Fuerteventura",
  "La Palma",
  "La Gomera",
  "El Hierro",
  "La Graciosa"
];

export const languageOptions = [
  { value: "es", label: "Espanol" },
  { value: "en", label: "Ingles" },
  { value: "de", label: "Aleman" },
  { value: "fr", label: "Frances" },
  { value: "it", label: "Italiano" }
];

export type CommunityPayload = {
  name: string;
  address: string;
  postalCode: string;
  city: string;
  municipality: string;
  island: string;
  housingUnits: number;
  commercialUnits: number;
  administratorName: string;
  administratorPhone: string;
  administratorEmail: string;
  activeLanguages: string[];
  status: CommunityStatus;
};

export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function parseCommunityFormData(formData: FormData): CommunityPayload {
  const name = String(formData.get("name") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const postalCode = String(formData.get("postalCode") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  const municipality = String(formData.get("municipality") ?? "").trim();
  const island = String(formData.get("island") ?? "").trim();
  const administratorEmail = String(formData.get("administratorEmail") ?? "").trim();
  const statusValue = String(formData.get("status") ?? CommunityStatus.ACTIVE);

  const payload: CommunityPayload = {
    name,
    address,
    postalCode,
    city,
    municipality,
    island,
    housingUnits: Number(formData.get("housingUnits") ?? 0),
    commercialUnits: Number(formData.get("commercialUnits") ?? 0),
    administratorName: String(formData.get("administratorName") ?? "").trim(),
    administratorPhone: String(formData.get("administratorPhone") ?? "").trim(),
    administratorEmail,
    activeLanguages: formData.getAll("activeLanguages").map(String),
    status: statusValue === CommunityStatus.INACTIVE ? CommunityStatus.INACTIVE : CommunityStatus.ACTIVE
  };

  validateCommunityPayload(payload);
  return payload;
}

export function validateCommunityPayload(payload: CommunityPayload) {
  if (!payload.name || !payload.address || !payload.postalCode || !payload.city || !payload.island) {
    throw new Error("Nombre, direccion, codigo postal, municipio e isla son obligatorios.");
  }

  if (!canaryIslands.includes(payload.island)) {
    throw new Error("La isla seleccionada no es valida.");
  }

  if (!Number.isInteger(payload.housingUnits) || payload.housingUnits < 0) {
    throw new Error("El numero de viviendas debe ser un entero positivo.");
  }

  if (!Number.isInteger(payload.commercialUnits) || payload.commercialUnits < 0) {
    throw new Error("El numero de locales debe ser un entero positivo.");
  }

  if (payload.administratorEmail && !payload.administratorEmail.includes("@")) {
    throw new Error("El email del administrador no es valido.");
  }

  if (payload.activeLanguages.length === 0) {
    payload.activeLanguages = ["es"];
  }
}