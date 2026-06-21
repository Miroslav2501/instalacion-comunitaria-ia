import Link from "next/link";
import { ArrowRight, LayoutDashboard, LogIn } from "lucide-react";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-background">
      <section className="mx-auto flex min-h-screen max-w-6xl flex-col px-6 py-6">
        <nav className="flex items-center justify-between">
          <Link href="/" className="text-xl font-semibold tracking-normal text-foreground">Comunidad Facil IA</Link>
          <div className="flex items-center gap-2">
            <Link href="/login" className="inline-flex items-center gap-2 rounded-md border border-foreground/15 bg-white px-4 py-2 text-sm font-medium text-foreground transition hover:border-primary hover:text-primary">Login <LogIn size={16} /></Link>
            <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-md bg-foreground px-4 py-2 text-sm font-medium text-white transition hover:bg-primary">Dashboard <LayoutDashboard size={16} /></Link>
          </div>
        </nav>
        <div className="grid flex-1 items-center gap-10 py-16 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="mb-5 text-sm font-semibold uppercase tracking-[0.18em] text-primary">SaaS independiente</p>
            <h1 className="max-w-4xl text-5xl font-semibold leading-tight tracking-normal text-foreground md:text-7xl">Comunidad Facil IA</h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-foreground/70">Base limpia para construir una plataforma de gestion de comunidades con autenticacion, roles, Next.js, TypeScript, Tailwind CSS, PostgreSQL y Prisma.</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/login" className="inline-flex items-center gap-2 rounded-md bg-accent px-5 py-3 text-sm font-semibold text-white shadow-soft transition hover:bg-foreground">Entrar <ArrowRight size={18} /></Link>
            </div>
          </div>
          <div className="rounded-lg border border-foreground/10 bg-white p-5 shadow-soft">
            <div className="rounded-md bg-muted p-6">
              <p className="text-sm font-medium text-primary">Estado del proyecto</p>
              <h2 className="mt-3 text-2xl font-semibold text-foreground">Autenticacion preparada</h2>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {["Login", "Logout", "Rutas protegidas", "Roles", "Prisma", "PostgreSQL"].map((item) => (
                  <div key={item} className="rounded-md bg-white px-4 py-3 text-sm font-medium text-foreground">{item}</div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
