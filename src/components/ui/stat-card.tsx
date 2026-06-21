import type { ComponentType } from "react";

type StatCardProps = {
  title: string;
  value: number;
  description?: string;
  icon: ComponentType<{ size?: number; className?: string }>;
  tone?: "primary" | "accent" | "warning" | "neutral";
};

export function StatCard({ title, value, description, icon: Icon, tone = "neutral" }: StatCardProps) {
  const toneClassNames = {
    primary: "bg-primary/10 text-primary",
    accent: "bg-accent/10 text-accent",
    warning: "bg-amber-100 text-amber-700",
    neutral: "bg-muted text-foreground"
  }[tone];

  return (
    <article className="rounded-lg border border-foreground/10 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-foreground/60">{title}</p>
          <p className="mt-3 text-3xl font-semibold tracking-normal text-foreground">
            {new Intl.NumberFormat("es-ES").format(value)}
          </p>
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-md ${toneClassNames}`}>
          <Icon size={21} />
        </div>
      </div>
      {description && <p className="mt-4 text-sm leading-6 text-foreground/60">{description}</p>}
    </article>
  );
}