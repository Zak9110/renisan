import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  ArrowRight,
  BellRing,
  BookOpen,
  FileCheck2,
  PenLine,
  ShieldAlert,
  Smartphone,
  Target,
  type LucideIcon,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { NavBar } from "@/components/NavBar";
import { PageHeader } from "@/components/PageHeader";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Guides" });
  return { title: t("title"), description: t("subtitle") };
}

interface Guide {
  id: string;
  icon: LucideIcon;
  steps: number;
  cta?: { href: string; key: string };
}

const guides: Guide[] = [
  { id: "chances", icon: Target, steps: 4, cta: { href: "/admissions", key: "ctaChecker" } },
  { id: "documents", icon: FileCheck2, steps: 5, cta: { href: "/lists", key: "ctaLists" } },
  { id: "scams", icon: ShieldAlert, steps: 4, cta: { href: "/opportunities", key: "ctaVerified" } },
  { id: "essay", icon: PenLine, steps: 4 },
  { id: "offline", icon: Smartphone, steps: 3 },
  { id: "alerts", icon: BellRing, steps: 3, cta: { href: "/account", key: "ctaAccount" } },
];

export default async function GuidesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Guides");

  return (
    <>
      <NavBar locale={locale} />
      <main id="main-content">
        <PageHeader icon={BookOpen} title={t("title")} subtitle={t("subtitle")} />
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[16rem_1fr]">
          <nav aria-label={t("contents")} className="hidden lg:block">
            <div className="sticky top-20 flex flex-col gap-1">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{t("contents")}</p>
              {guides.map(({ id, icon: Icon }) => (
                <a
                  key={id}
                  href={`#${id}`}
                  className="flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-sm text-muted hover:bg-surface-2 hover:text-text"
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {t(`${id}.title`)}
                </a>
              ))}
            </div>
          </nav>

          <div className="flex flex-col gap-6">
            {guides.map(({ id, icon: Icon, steps, cta }) => (
              <section key={id} id={id} className="card flex flex-col gap-4 p-6 sm:p-8">
                <div className="flex items-start gap-4">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                    <Icon className="size-6" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="text-xl font-extrabold tracking-tight">{t(`${id}.title`)}</h2>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{t(`${id}.intro`)}</p>
                  </div>
                </div>
                <ol className="flex flex-col gap-3">
                  {Array.from({ length: steps }, (_, i) => i + 1).map((n) => (
                    <li key={n} className="flex gap-3 rounded-xl bg-surface-2/70 p-4">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-white">
                        {n}
                      </span>
                      <p className="text-sm leading-relaxed">{t(`${id}.step${n}`)}</p>
                    </li>
                  ))}
                </ol>
                {cta && (
                  <Link href={cta.href} className="btn btn-secondary self-start">
                    {t(cta.key)}
                    <ArrowRight className="flip-rtl size-4" aria-hidden="true" />
                  </Link>
                )}
              </section>
            ))}
            <p className="border-s-4 border-accent ps-3 text-sm text-muted">{t("disclaimer")}</p>
          </div>
        </div>
      </main>
    </>
  );
}
