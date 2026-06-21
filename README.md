# Comunidad Facil IA

Base inicial de una aplicacion web SaaS independiente construida con Next.js, TypeScript, Tailwind CSS, PostgreSQL, Prisma y autenticacion con roles.

## Requisitos

- Node.js 20 o superior
- npm
- PostgreSQL local o Docker

## Instalacion

```bash
npm install
```

Copia las variables de entorno:

```bash
cp .env.example .env
```

Configura `AUTH_SECRET` con un valor largo y seguro. Para desarrollo puedes generar uno con:

```bash
openssl rand -base64 32
```

Para usar Supabase Storage en las fotos de incidencias, anade tambien:

```env
NEXT_PUBLIC_SUPABASE_URL="https://tu-proyecto.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="tu-anon-key"
SUPABASE_SERVICE_ROLE_KEY="tu-service-role-key"
```

`SUPABASE_SERVICE_ROLE_KEY` solo debe existir en el servidor. No la compartas ni la expongas en el navegador.

Si quieres levantar PostgreSQL con Docker:

```bash
docker compose up -d
```

Genera el cliente de Prisma y crea la primera migracion:

```bash
npm run db:generate
npm run db:migrate
```

Carga los datos de ejemplo:

```bash
npm run db:seed
```

Arranca el entorno de desarrollo:

```bash
npm run dev
```

La aplicacion estara disponible en `http://localhost:3000`.

## Supabase Storage

Las fotos reales de incidencias se guardan en el bucket `incident-photos`.

La aplicacion intenta crear el bucket automaticamente cuando se sube la primera foto, usando `SUPABASE_SERVICE_ROLE_KEY`. Si Supabase no permite crearlo por codigo o prefieres hacerlo manualmente:

1. Entra en Supabase y abre tu proyecto.
2. Ve a `Storage`.
3. Crea un bucket llamado `incident-photos`.
4. Marcalo como publico, porque la aplicacion guarda URLs publicas para mostrar la galeria.
5. Limita el tamano maximo a `5 MB`.
6. Permite solo estos tipos MIME: `image/jpeg`, `image/png`, `image/webp`.

Las rutas se organizan por comunidad e incidencia:

```text
incident-photos/{communityId}/{incidentId}/{archivo-unico}.jpg
```

## Usuarios de prueba

- Superadmin: `superadmin@comunidadfacilia.local`
- Administrador: `admin@comunidadfacilia.local`
- Contrasena para ambos: `Comunidad123!`

## Roles

- `SUPERADMIN`
- `ADMINISTRATOR`
- `PRESIDENT`
- `OWNER`
- `PROVIDER`

## Estructura

```text
src/
  app/
    api/auth/[...nextauth]/
    dashboard/
    login/
    globals.css
    layout.tsx
    page.tsx
  components/
    layout/
    ui/
  lib/
    permissions.ts
    prisma.ts
    session.ts
  styles/
  types/
prisma/
  schema.prisma
  seed.ts
```

## Scripts

- `npm run dev`: arranca Next.js en desarrollo.
- `npm run build`: compila la aplicacion.
- `npm run start`: ejecuta la version compilada.
- `npm run lint`: revisa reglas de calidad.
- `npm run typecheck`: revisa TypeScript.
- `npm run db:generate`: genera Prisma Client.
- `npm run db:migrate`: crea/aplica migraciones locales.
- `npm run db:seed`: carga usuarios y datos de ejemplo.
- `npm run db:studio`: abre Prisma Studio.
