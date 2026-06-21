import { OwnerStatus, OwnerType, PreferredLanguage, UserRole } from "@prisma/client";

export const ownerTypeOptions = [
  { value: OwnerType.OWNER, label: "Propietario" },
  { value: OwnerType.TENANT, label: "Inquilino" },
  { value: OwnerType.PRESIDENT, label: "Presidente" },
  { value: OwnerType.BOARD_MEMBER, label: "Vocal" }
];

export const preferredLanguageOptions = [
  { value: PreferredLanguage.ES, label: "Espanol" },
  { value: PreferredLanguage.EN, label: "Ingles" },
  { value: PreferredLanguage.DE, label: "Aleman" },
  { value: PreferredLanguage.FR, label: "Frances" },
  { value: PreferredLanguage.IT, label: "Italiano" }
];

export type OwnerPayload = {
  name: string;
  dniNie: string;
  email: string;
  whatsappPhone: string;
  preferredLanguage: PreferredLanguage;
  communityId: string;
  propertyUnitLabel: string;
  portal: string;
  unitFloor: string;
  unitDoor: string;
  ownerType: OwnerType;
  ownerStatus: OwnerStatus;
  allowsWhatsapp: boolean;
  internalNotes: string;
};

export function ownerTypeToUserRole(ownerType: OwnerType) {
  return ownerType === OwnerType.PRESIDENT ? UserRole.PRESIDENT : UserRole.OWNER;
}

export function parseOwnerFormData(formData: FormData): OwnerPayload {
  const payload: OwnerPayload = {
    name: String(formData.get("name") ?? "").trim(),
    dniNie: String(formData.get("dniNie") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    whatsappPhone: String(formData.get("whatsappPhone") ?? "").trim(),
    preferredLanguage: parseLanguage(String(formData.get("preferredLanguage") ?? PreferredLanguage.ES)),
    communityId: String(formData.get("communityId") ?? "").trim(),
    propertyUnitLabel: String(formData.get("propertyUnitLabel") ?? "").trim(),
    portal: String(formData.get("portal") ?? "").trim(),
    unitFloor: String(formData.get("unitFloor") ?? "").trim(),
    unitDoor: String(formData.get("unitDoor") ?? "").trim(),
    ownerType: parseOwnerType(String(formData.get("ownerType") ?? OwnerType.OWNER)),
    ownerStatus: String(formData.get("ownerStatus") ?? OwnerStatus.ACTIVE) === OwnerStatus.INACTIVE ? OwnerStatus.INACTIVE : OwnerStatus.ACTIVE,
    allowsWhatsapp: formData.get("allowsWhatsapp") === "on" || formData.get("allowsWhatsapp") === "true",
    internalNotes: String(formData.get("internalNotes") ?? "").trim()
  };

  validateOwnerPayload(payload);
  return payload;
}

export function validateOwnerPayload(payload: OwnerPayload) {
  if (!payload.name || !payload.email || !payload.communityId || !payload.propertyUnitLabel) {
    throw new Error("Nombre, email, comunidad y vivienda son obligatorios.");
  }

  if (!payload.email.includes("@")) {
    throw new Error("El email no es valido.");
  }
}

function parseOwnerType(value: string) {
  return Object.values(OwnerType).includes(value as OwnerType) ? (value as OwnerType) : OwnerType.OWNER;
}

function parseLanguage(value: string) {
  return Object.values(PreferredLanguage).includes(value as PreferredLanguage) ? (value as PreferredLanguage) : PreferredLanguage.ES;
}