import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

/** Header band for inner pages: a quiet wash, display title, and a glazed-brick frieze at its foot. */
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
    <section className="hero-glow relative border-b border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 pb-9 pt-10 sm:pb-11 sm:pt-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-start gap-4">
            {Icon && (
              <span className="icon-3d hidden size-12 shrink-0 sm:flex">
                <Icon className="size-6" aria-hidden="true" />
              </span>
            )}
            <div className="flex flex-col gap-1.5">
              {eyebrow && <p className="text-sm font-semibold text-accent">{eyebrow}</p>}
              <h1 className="text-start text-3xl font-extrabold sm:text-4xl">{title}</h1>
              {subtitle && (
                <p className="max-w-2xl text-start text-sm leading-relaxed text-muted sm:text-base">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
        {children}
      </div>
    </section>
  );
}
