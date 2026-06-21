import bcrypt from "bcryptjs";
import {
  IncidentPriority,
  IncidentStatus,
  MessageChannel,
  OwnerStatus,
  OwnerType,
  PreferredLanguage,
  PrismaClient,
  ReservationStatus,
  UserRole
} from "@prisma/client";

const prisma = new PrismaClient();

async function upsertUnit(data: {
  communityId: string;
  label: string;
  portal: string;
  floor: string;
  door: string;
}) {
  return prisma.propertyUnit.upsert({
    where: { communityId_label: { communityId: data.communityId, label: data.label } },
    update: { portal: data.portal, floor: data.floor, door: data.door, unitType: "Vivienda" },
    create: { ...data, unitType: "Vivienda" }
  });
}

async function upsertOwner(data: {
  name: string;
  email: string;
  dniNie?: string;
  whatsappPhone: string;
  preferredLanguage: PreferredLanguage;
  ownerType: OwnerType;
  communityId: string;
  propertyUnitId: string;
  portal: string;
  unitFloor: string;
  unitDoor: string;
  notes?: string;
  passwordHash: string;
}) {
  return prisma.user.upsert({
    where: { email: data.email },
    update: {
      name: data.name,
      dniNie: data.dniNie,
      phone: data.whatsappPhone,
      whatsappPhone: data.whatsappPhone,
      preferredLanguage: data.preferredLanguage,
      ownerType: data.ownerType,
      ownerStatus: OwnerStatus.ACTIVE,
      allowsWhatsapp: true,
      internalNotes: data.notes,
      portal: data.portal,
      unitFloor: data.unitFloor,
      unitDoor: data.unitDoor,
      role: data.ownerType === OwnerType.PRESIDENT ? UserRole.PRESIDENT : UserRole.OWNER,
      communityId: data.communityId,
      propertyUnitId: data.propertyUnitId,
      passwordHash: data.passwordHash
    },
    create: {
      name: data.name,
      email: data.email,
      passwordHash: data.passwordHash,
      dniNie: data.dniNie,
      phone: data.whatsappPhone,
      whatsappPhone: data.whatsappPhone,
      preferredLanguage: data.preferredLanguage,
      ownerType: data.ownerType,
      ownerStatus: OwnerStatus.ACTIVE,
      allowsWhatsapp: true,
      internalNotes: data.notes,
      portal: data.portal,
      unitFloor: data.unitFloor,
      unitDoor: data.unitDoor,
      role: data.ownerType === OwnerType.PRESIDENT ? UserRole.PRESIDENT : UserRole.OWNER,
      communityId: data.communityId,
      propertyUnitId: data.propertyUnitId
    }
  });
}


async function upsertIncident(data: {
  ticketNumber: string;
  title: string;
  description: string;
  category: any;
  urgency: any;
  workflowStatus: any;
  priority: any;
  status: any;
  communityId: string;
  reporterId: string;
  propertyUnitId: string;
  providerId?: string;
}) {
  return prisma.incident.upsert({
    where: { ticketNumber: data.ticketNumber },
    update: data,
    create: {
      ...data,
      histories: { create: { newStatus: data.workflowStatus, comment: "Incidencia de ejemplo" } },
      photos: { create: [{ url: `https://example.com/incidents/${data.ticketNumber}.jpg`, altText: data.title }] }
    }
  });
}
async function main() {
  const passwordHash = await bcrypt.hash("Comunidad123!", 12);

  const community = await prisma.community.upsert({
    where: { slug: "residencial-atlantico-las-palmas" },
    update: {
      municipality: "Las Palmas de Gran Canaria",
      island: "Gran Canaria",
      housingUnits: 48,
      commercialUnits: 4,
      administratorName: "Marta Santana",
      administratorPhone: "+34928111222",
      administratorEmail: "administracion@residencialatlantico.example",
      activeLanguages: ["es", "en", "de"],
      status: "ACTIVE"
    },
    create: {
      name: "Residencial Atlantico",
      slug: "residencial-atlantico-las-palmas",
      address: "Calle Leon y Castillo 123",
      city: "Las Palmas de Gran Canaria",
      municipality: "Las Palmas de Gran Canaria",
      province: "Las Palmas",
      island: "Gran Canaria",
      postalCode: "35004",
      country: "Espana",
      housingUnits: 48,
      commercialUnits: 4,
      administratorName: "Marta Santana",
      administratorPhone: "+34928111222",
      administratorEmail: "administracion@residencialatlantico.example",
      activeLanguages: ["es", "en", "de"],
      status: "ACTIVE"
    }
  });

  const units = await Promise.all([
    upsertUnit({ communityId: community.id, label: "Portal A - 1A", portal: "A", floor: "1", door: "A" }),
    upsertUnit({ communityId: community.id, label: "Portal A - 2B", portal: "A", floor: "2", door: "B" }),
    upsertUnit({ communityId: community.id, label: "Portal A - 3C", portal: "A", floor: "3", door: "C" }),
    upsertUnit({ communityId: community.id, label: "Portal B - 1D", portal: "B", floor: "1", door: "D" }),
    upsertUnit({ communityId: community.id, label: "Portal B - 4A", portal: "B", floor: "4", door: "A" }),
    upsertUnit({ communityId: community.id, label: "Portal C - Bajo 1", portal: "C", floor: "Bajo", door: "1" })
  ]);

  const superadmin = await prisma.user.upsert({
    where: { email: "superadmin@comunidadfacilia.local" },
    update: { passwordHash, role: UserRole.SUPERADMIN },
    create: { name: "Superadmin Demo", email: "superadmin@comunidadfacilia.local", passwordHash, phone: "+34600000001", role: UserRole.SUPERADMIN }
  });

  const administrator = await prisma.user.upsert({
    where: { email: "admin@comunidadfacilia.local" },
    update: { passwordHash, role: UserRole.ADMINISTRATOR, communityId: community.id },
    create: { name: "Administradora Demo", email: "admin@comunidadfacilia.local", passwordHash, phone: "+34600000002", role: UserRole.ADMINISTRATOR, communityId: community.id }
  });

  const owners = await Promise.all([
    upsertOwner({ name: "Laura Naranjo", email: "laura.naranjo@example.com", dniNie: "42800111A", whatsappPhone: "+34622123456", preferredLanguage: PreferredLanguage.ES, ownerType: OwnerType.OWNER, communityId: community.id, propertyUnitId: units[4].id, portal: "B", unitFloor: "4", unitDoor: "A", notes: "Propietaria residente.", passwordHash }),
    upsertOwner({ name: "Pedro Suarez", email: "pedro.suarez@example.com", dniNie: "42800222B", whatsappPhone: "+34622123457", preferredLanguage: PreferredLanguage.ES, ownerType: OwnerType.OWNER, communityId: community.id, propertyUnitId: units[0].id, portal: "A", unitFloor: "1", unitDoor: "A", passwordHash }),
    upsertOwner({ name: "Ana Martel", email: "ana.martel@example.com", dniNie: "42800333C", whatsappPhone: "+34622123458", preferredLanguage: PreferredLanguage.ES, ownerType: OwnerType.BOARD_MEMBER, communityId: community.id, propertyUnitId: units[2].id, portal: "A", unitFloor: "3", unitDoor: "C", notes: "Vocal de la comunidad.", passwordHash }),
    upsertOwner({ name: "John Davies", email: "john.davies@example.com", whatsappPhone: "+447700900123", preferredLanguage: PreferredLanguage.EN, ownerType: OwnerType.OWNER, communityId: community.id, propertyUnitId: units[3].id, portal: "B", unitFloor: "1", unitDoor: "D", passwordHash }),
    upsertOwner({ name: "Klaus Weber", email: "klaus.weber@example.com", whatsappPhone: "+4915112345678", preferredLanguage: PreferredLanguage.DE, ownerType: OwnerType.OWNER, communityId: community.id, propertyUnitId: units[1].id, portal: "A", unitFloor: "2", unitDoor: "B", passwordHash }),
    upsertOwner({ name: "Sofia Ramos", email: "sofia.ramos@example.com", dniNie: "42800444D", whatsappPhone: "+34622123459", preferredLanguage: PreferredLanguage.ES, ownerType: OwnerType.TENANT, communityId: community.id, propertyUnitId: units[5].id, portal: "C", unitFloor: "Bajo", unitDoor: "1", notes: "Inquilina con permiso de comunicacion por WhatsApp.", passwordHash })
  ]);

  const president = await upsertOwner({ name: "Carlos Medina", email: "presidencia@residencialatlantico.example", whatsappPhone: "+34600111222", preferredLanguage: PreferredLanguage.ES, ownerType: OwnerType.PRESIDENT, communityId: community.id, propertyUnitId: units[1].id, portal: "A", unitFloor: "2", unitDoor: "B", notes: "Presidente actual.", passwordHash });

  const provider = (await prisma.provider.findFirst({ where: { email: "avisos@mantenimientosguanarteme.example", communityId: community.id } })) ?? await prisma.provider.create({
    data: { name: "Mantenimientos Guanarteme SL", serviceType: "Fontaneria y mantenimiento general", email: "avisos@mantenimientosguanarteme.example", phone: "+34928222333", communityId: community.id }
  });

  await prisma.user.upsert({
    where: { email: "tecnico@mantenimientosguanarteme.example" },
    update: { passwordHash, providerId: provider.id, role: UserRole.PROVIDER, communityId: community.id },
    create: { name: "Daniel Cabrera", email: "tecnico@mantenimientosguanarteme.example", passwordHash, phone: "+34633123456", role: UserRole.PROVIDER, communityId: community.id, providerId: provider.id }
  });

  const existingIncident = await prisma.incident.findFirst({ where: { title: "Humedad en garaje comunitario", communityId: community.id } });
  const incident = existingIncident ?? await prisma.incident.create({
    data: {
      title: "Humedad en garaje comunitario",
      description: "Se detecta humedad junto a la plaza 18 del garaje tras las ultimas lluvias.",
      status: IncidentStatus.IN_PROGRESS,
      priority: IncidentPriority.HIGH,
      communityId: community.id,
      propertyUnitId: units[4].id,
      reporterId: owners[0].id,
      assigneeId: administrator.id,
      providerId: provider.id,
      photos: { create: [{ url: "https://example.com/incidents/humedad-garaje-1.jpg", altText: "Humedad visible en pared del garaje" }] }
    }
  });

  if (!(await prisma.document.findFirst({ where: { title: "Acta junta ordinaria enero 2026", communityId: community.id } }))) {
    await prisma.document.create({ data: { title: "Acta junta ordinaria enero 2026", description: "Resumen de acuerdos aprobados por la comunidad.", fileUrl: "https://example.com/docs/acta-enero-2026.pdf", category: "Actas", communityId: community.id, uploadedById: administrator.id } });
  }

  if (!(await prisma.notice.findFirst({ where: { title: "Corte temporal de agua", communityId: community.id } }))) {
    await prisma.notice.create({ data: { title: "Corte temporal de agua", body: "El proximo martes se realizara una intervencion de mantenimiento entre las 09:00 y las 11:00.", publishedAt: new Date("2026-06-20T09:00:00.000Z"), communityId: community.id, authorId: president.id } });
  }

  if (!(await prisma.reservation.findFirst({ where: { title: "Reserva de sala comunitaria", communityId: community.id } }))) {
    await prisma.reservation.create({ data: { title: "Reserva de sala comunitaria", sharedSpace: "Sala comunitaria", startsAt: new Date("2026-06-28T18:00:00.000Z"), endsAt: new Date("2026-06-28T20:00:00.000Z"), status: ReservationStatus.APPROVED, communityId: community.id, propertyUnitId: units[1].id, requestedById: president.id } });
  }


  const seededIncident = await upsertIncident({ ticketNumber: "INC-2026-000001", title: "Fuga de agua en garaje", description: "Fuga de agua detectada en el garaje comunitario junto a la plaza 18.", category: "WATER", urgency: "HIGH", workflowStatus: "IN_PROGRESS", priority: IncidentPriority.HIGH, status: IncidentStatus.IN_PROGRESS, communityId: community.id, propertyUnitId: units[4].id, reporterId: owners[0].id, providerId: provider.id });
  await upsertIncident({ ticketNumber: "INC-2026-000002", title: "Ascensor parado", description: "El ascensor del portal A esta parado y no responde desde esta manana.", category: "ELEVATOR", urgency: "EMERGENCY", workflowStatus: "ASSIGNED", priority: IncidentPriority.URGENT, status: IncidentStatus.IN_PROGRESS, communityId: community.id, propertyUnitId: units[1].id, reporterId: president.id, providerId: provider.id });
  await upsertIncident({ ticketNumber: "INC-2026-000003", title: "Limpieza deficiente en portal", description: "La limpieza del portal B no se ha realizado correctamente esta semana.", category: "CLEANING", urgency: "MEDIUM", workflowStatus: "UNDER_REVIEW", priority: IncidentPriority.MEDIUM, status: IncidentStatus.OPEN, communityId: community.id, propertyUnitId: units[3].id, reporterId: owners[3].id });
  await upsertIncident({ ticketNumber: "INC-2026-000004", title: "Luz fundida en escalera", description: "Hay una luz fundida en la escalera entre la planta 2 y 3 del portal A.", category: "ELECTRICITY", urgency: "LOW", workflowStatus: "NEW", priority: IncidentPriority.LOW, status: IncidentStatus.OPEN, communityId: community.id, propertyUnitId: units[2].id, reporterId: owners[2].id });

  if (!(await prisma.messageLog.findFirst({ where: { subject: "Incidencia recibida", userId: owners[0].id } }))) {
    await prisma.messageLog.create({ data: { channel: MessageChannel.EMAIL, recipient: owners[0].email, subject: "Incidencia recibida", body: "Hemos registrado la incidencia de humedad en el garaje y ya esta asignada al proveedor.", sentAt: new Date("2026-06-21T10:00:00.000Z"), communityId: community.id, userId: owners[0].id, incidentId: seededIncident.id } });
  }


  console.log(`Seed creado para ${community.name}, ${community.city}`);
  console.log(`Superadmin: ${superadmin.email} / Comunidad123!`);
  console.log(`Administrador: ${administrator.email} / Comunidad123!`);
  console.log(`Propietarios/Inquilinos cargados: ${owners.length + 1}`);
}

main().catch((error) => { console.error(error); process.exit(1); }).finally(async () => { await prisma.$disconnect(); });