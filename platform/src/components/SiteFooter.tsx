import { useTranslations } from "next-intl";
import { ShieldCheck } from "lucide-react";
import { GLYPH_TEST } from "@/i18n/config";
import { Link } from "@/i18n/navigation";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { LogoMark } from "./Logo";

export function SiteFooter({ locale }: { locale: string }) {
  const t = useTranslations("Footer");
  const nav = useTranslations("Nav");
  const year = new Date().getFullYear();

  const columns: { title: string; links: { href: string; label: string }[] }[] = [
    {
      title: t("explore"),
      links: [
        { href: "/opportunities", label: nav("opportunities") },
        { href: "/admissions", label: nav("admissions") },
        { href: "/guides", label: nav("guides") },
      ],
    },
    {
      title: t("yourSpace"),
      links: [
        { href: "/lists", label: nav("lists") },
        { href: "/account", label: nav("account") },
        { href: "/submit", label: nav("submit") },
      ],
    },
  ];

  return (
    <footer className="relative mt-24 overflow-hidden bg-surface pb-20 sm:pb-0">
      <div aria-hidden="true" className="frieze" />
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-[1.4fr_1fr_1fr_1.4fr]">
        <div className="flex flex-col gap-4">
          <Link href="/" className="flex items-center gap-2.5 self-start">
            <LogoMark className="size-9" />
            <span className="text-lg font-extrabold tracking-tight">Renisan</span>
          </Link>
          <p className="max-w-xs text-sm leading-relaxed text-muted">{t("about")}</p>
          <p className="flex max-w-xs items-start gap-2 text-xs font-medium text-muted">
            <ShieldCheck className="mt-px size-4 shrink-0 text-success" aria-hidden="true" />
            {t("trust")}
          </p>
        </div>

        {columns.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="mb-3 text-sm font-bold">{col.title}</h2>
            <ul className="flex flex-col gap-1">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="inline-flex min-h-9 items-center text-sm font-medium text-muted transition-colors hover:text-accent"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <div>
          <h2 className="mb-3 text-sm font-bold">{t("language")}</h2>
          <LanguageSwitcher current={locale} />
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} Renisan · {t("freeNote")}
          </p>
          {/* Required by .agents/rules/10-i18n-rtl.md: proves Sorani glyphs render with the self-hosted font. */}
          <p lang="ckb" dir="rtl" className="text-sm" data-testid="glyph-test">
            {GLYPH_TEST}
          </p>
        </div>
      </div>
    </footer>
  );
}
