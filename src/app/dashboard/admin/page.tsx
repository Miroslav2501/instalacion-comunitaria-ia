import Link from "next/link";
import { requireRole } from "@/lib/session";

export default async function AdminDashboardPage() {
  const user = await requireRole(["SUPERADMIN", "ADMINISTRATOR"]);

  return (
    <main className="min-h-screen bg-background px-6 py-8">
      <section className="mx-auto max-w-5xl rounded-lg border border-foreground/10 bg-white p-8 shadow-soft">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Administracion</p>
        <h1 className="mt-4 text-3xl font-semibold text-foreground">Zona protegida por rol</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-foreground/65">
          Acceso permitido para {user.name ?? user.email} con rol {user.role}.
        </p>
        <Link href="/dashboard" className="mt-8 inline-flex rounded-md bg-foreground px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary">
          Volver al dashboard
        </Link>
      </section>
    </main>
  );
}
