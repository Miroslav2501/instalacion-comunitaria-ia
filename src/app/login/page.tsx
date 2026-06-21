import Link from "next/link";
import { redirect } from "next/navigation";
import { LogIn } from "lucide-react";
import { auth } from "@/auth";
import { loginAction } from "./actions";

export default async function LoginPage() {
  const session = await auth();

  if (session?.user) {
    redirect("/dashboard");
  }

  return (
    <main className="min-h-screen bg-background px-6 py-8">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md flex-col justify-center">
        <Link href="/" className="mb-8 text-xl font-semibold text-foreground">
          Comunidad Facil IA
        </Link>

        <section className="rounded-lg border border-foreground/10 bg-white p-6 shadow-soft">
          <div className="mb-6 flex h-11 w-11 items-center justify-center rounded-md bg-muted text-primary">
            <LogIn size={21} />
          </div>
          <h1 className="text-2xl font-semibold text-foreground">Acceso</h1>
          <p className="mt-2 text-sm leading-6 text-foreground/65">
            Entra con un usuario de prueba o con las credenciales que cargues desde Prisma.
          </p>

          <form action={loginAction} className="mt-6 space-y-4">
            <label className="block text-sm font-medium text-foreground">
              Email
              <input
                className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2 text-sm outline-none transition focus:border-primary"
                name="email"
                type="email"
                autoComplete="email"
                defaultValue="superadmin@comunidadfacilia.local"
                required
              />
            </label>
            <label className="block text-sm font-medium text-foreground">
              Contrasena
              <input
                className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2 text-sm outline-none transition focus:border-primary"
                name="password"
                type="password"
                autoComplete="current-password"
                defaultValue="Comunidad123!"
                required
              />
            </label>
            <button className="inline-flex w-full items-center justify-center rounded-md bg-foreground px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary">
              Entrar
            </button>
          </form>

          <div className="mt-5 rounded-md bg-background p-4 text-sm leading-6 text-foreground/70">
            <p className="font-medium text-foreground">Usuarios de prueba</p>
            <p>superadmin@comunidadfacilia.local</p>
            <p>admin@comunidadfacilia.local</p>
            <p>Contrasena: Comunidad123!</p>
          </div>
        </section>
      </div>
    </main>
  );
}
