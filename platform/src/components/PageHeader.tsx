import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

/** Top band for inner pages: icon tile, title, subtitle and optional actions. */
export function PageHeader({
  icon: Icon,
  eyebrow,
  title,
  subtitle,
  actions,
  children,
}: {
  icon?: LucideIcon;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="hero-glow relative overflow-hidden border-b border-border">
      <div className="dot-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      <div className="relative mx-auto flex max-w-6xl flex-col gap-5 px-4 py-8 sm:py-10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            {Icon && (
              <span className="hidden size-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-white shadow-card sm:flex">
                <Icon className="size-6" aria-hidden="true" />
              </span>
            )}
            <div className="flex flex-col gap-1.5">
              {eyebrow && (
                <p className="text-xs font-semibold uppercase tracking-wide text-accent">{eyebrow}</p>
              )}
              <h1 className="text-start text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
              {subtitle && <p className="max-w-2xl text-start text-sm text-muted sm:text-base">{subtitle}</p>}
            </div>
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
        {children}
      </div>
    </section>
  );
}
