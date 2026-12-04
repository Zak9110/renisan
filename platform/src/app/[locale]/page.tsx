import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  BookmarkCheck,
  CalendarX2,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  GraduationCap,
  Languages,
  Megaphone,
  School,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Tag,
  WifiOff,
  XCircle,
} from "lucide-react";
import { pickText, type Locale } from "@/i18n/config";
import { Link } from "@/i18n/navigation";
import { NavBar } from "@/components/NavBar";
import { DeadlineChip } from "@/components/DeadlineChip";
import { typeIcon, typeTone } from "@/components/opportunityMeta";
import { getDb } from "@/lib/db-singleton";
import { getHomeStats, type HomeStats } from "@/lib/home/stats";

// Counts and deadlines are read live, refreshed at most every 10 minutes.
export const revalidate = 600;

async function loadStats(): Promise<HomeStats | null> {
  try {
    return await getHomeStats(await getDb());
  } catch {
    return null;
  }
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Home");
  const tc = await getTranslations("Common");
  const ta = await getTranslations("Admissions");
  const stats = await loadStats();
  const nf = new Intl.NumberFormat("en-US");

  const tools = [
    { icon: GraduationCap, title: t("tool1Title"), body: t("tool1Body"), href: "/admissions" },
    { icon: Sparkles, title: t("tool2Title"), body: t("tool2Body"), href: "/opportunities" },
    { icon: BookmarkCheck, title: t("tool3Title"), body: t("tool3Body"), href: "/lists" },
    { icon: Bell, title: t("tool4Title"), body: t("tool4Body"), href: "/account" },
    { icon: WifiOff, title: t("tool5Title"), body: t("tool5Body"), href: "/guides" },
    { icon: Megaphone, title: t("tool6Title"), body: t("tool6Body"), href: "/submit" },
  ];
  const trust = [
    { icon: BadgeCheck, title: t("trust1Title"), body: t("trust1Body") },
    { icon: CalendarX2, title: t("trust2Title"), body: t("trust2Body") },
    { icon: Tag, title: t("trust3Title"), body: t("trust3Body") },
    { icon: ShieldCheck, title: t("trust4Title"), body: t("trust4Body") },
  ];
  const faqs = [1, 2, 3, 4, 5].map((n) => ({ q: t(`faq${n}Q`), a: t(`faq${n}A`) }));
  const statItems = stats
    ? [
        { value: nf.format(stats.programmes), label: t("statProgrammes"), icon: School },
        { value: nf.format(stats.universities), label: t("statUniversities"), icon: GraduationCap },
        { value: nf.format(stats.openOpportunities), label: t("statOpportunities"), icon: Sparkles },
        { value: "4", label: t("statLanguages"), icon: Languages },
      ]
    : [];

  return (
    <>
      <NavBar locale={locale} />
      <main id="main-content">
        {/* Hero */}
        <section className="hero-glow relative overflow-hidden">
          <div className="dot-grid pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-10 sm:pt-16 lg:grid-cols-[1.15fr_1fr] lg:pb-20">
            <div className="animate-fade-up flex flex-col gap-6">
              <span className="chip self-start border border-accent/20 bg-accent-soft py-1.5 text-accent">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                {t("badge")}
              </span>
              <h1 className="text-start text-4xl font-extrabold leading-[1.15] tracking-tight sm:text-5xl">
                {t("heroTitleLead")} <span className="text-accent">{t("heroTitleAccent")}</span>
              </h1>
              <p className="max-w-xl text-start text-base leading-relaxed text-muted sm:text-lg">
                {t("heroSubtitle")}
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href="/opportunities" className="btn btn-primary min-h-12 px-5 text-base">
                  <Search className="size-5" aria-hidden="true" />
                  {t("ctaBrowse")}
                </Link>
                <Link href="/guides" className="btn btn-secondary min-h-12 px-5 text-base">
                  <CircleHelp className="size-5" aria-hidden="true" />
                  {t("ctaGuides")}
                </Link>
              </div>
            </div>

            {/* Quick admissions check: a plain GET form, works without JS */}
            <form
              action={`/${locale}/admissions`}
              method="get"
              className="card animate-fade-up relative flex flex-col gap-4 p-6 shadow-pop sm:p-7"
            >
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-white">
                  <GraduationCap className="size-6" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg font-bold">{t("quickTitle")}</h2>
                  <p className="text-sm text-muted">{t("quickNote")}</p>
                </div>
              </div>
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                {t("quickAverage")}
                <input
                  name="average"
                  type="number"
                  inputMode="decimal"
                  min={40}
                  max={110}
                  step="0.01"
                  required
                  placeholder="92.5"
                  className="field min-h-14 text-2xl font-bold"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                {ta("streamLabel")}
                <select name="stream" defaultValue="scientific" className="field">
                  <option value="scientific">{ta("streamScientific")}</option>
                  <option value="literary">{ta("streamLiterary")}</option>
                  <option value="applied">{ta("streamApplied")}</option>
                  <option value="vocational">{ta("streamVocational")}</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                {ta("systemLabel")}
                <select name="system" defaultValue="all" className="field">
                  <option value="all">{ta("systemAll")}</option>
                  <option value="federal">{ta("systemFederal")}</option>
                  <option value="krg">{ta("systemKrg")}</option>
                </select>
              </label>
              <button type="submit" className="btn btn-primary min-h-12 text-base">
                {t("quickSubmit")}
                <ArrowRight className="flip-rtl size-5" aria-hidden="true" />
              </button>
            </form>
          </div>
        </section>

        {/* Live stats */}
        {statItems.length > 0 && (
          <section aria-label={t("statsLabel")} className="mx-auto max-w-6xl px-4">
            <div className="card grid grid-cols-2 divide-border overflow-hidden lg:grid-cols-4 lg:divide-x rtl:lg:divide-x-reverse">
              {statItems.map(({ value, label, icon: Icon }) => (
                <div key={label} className="flex items-center gap-3 p-5">
                  <Icon className="size-8 shrink-0 text-accent opacity-80" aria-hidden="true" />
                  <div>
                    <p className="text-2xl font-extrabold tabular-nums sm:text-3xl">{value}</p>
                    <p className="text-xs text-muted sm:text-sm">{label}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Closing soon */}
        <section className="mx-auto max-w-6xl px-4 pt-16">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight">{t("closingTitle")}</h2>
              <p className="mt-1 text-sm text-muted">{t("closingSubtitle")}</p>
            </div>
            <Link href="/opportunities" className="btn btn-secondary">
              {tc("viewAll")}
              <ArrowRight className="flip-rtl size-4" aria-hidden="true" />
            </Link>
          </div>
          {stats && stats.closingSoon.length > 0 ? (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {stats.closingSoon.map((o) => {
                const Icon = typeIcon[o.type] ?? Sparkles;
                return (
                  <li key={o.id}>
                    <Link
                      href={`/opportunities/${o.id}`}
                      className="card group flex h-full flex-col gap-4 p-5 transition hover:-translate-y-0.5 hover:border-accent hover:shadow-pop"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`flex size-10 items-center justify-center rounded-xl ${typeTone[o.type] ?? "bg-surface-2"}`}
                        >
                          <Icon className="size-5" aria-hidden="true" />
                        </span>
                        <DeadlineChip deadline={o.deadline} rolling={o.rolling} />
                      </div>
                      <div className="flex flex-1 flex-col gap-1">
                        <h3 className="line-clamp-2 font-bold group-hover:text-accent">
                          <bdi>{pickText(o.title, locale as Locale)}</bdi>
                        </h3>
                        <p className="line-clamp-1 text-sm text-muted">
                          <bdi>{o.providerName}</bdi>
                        </p>
                      </div>
                      <p className="text-xs font-medium text-muted">
                        {tc(`type_${o.type}`)}
                        {o.fundingType ? ` · ${tc(`funding_${o.fundingType}`)}` : ""}
                      </p>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="card flex flex-col items-start gap-3 p-6 text-sm text-muted">
              <p>{t("closingEmpty")}</p>
              <Link href="/opportunities" className="btn btn-primary">
                {t("ctaBrowse")}
              </Link>
            </div>
          )}
        </section>

        {/* Tools */}
        <section className="mx-auto max-w-6xl px-4 pt-20">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <h2 className="text-3xl font-extrabold tracking-tight">{t("toolsTitle")}</h2>
            <p className="mt-3 text-muted">{t("toolsSubtitle")}</p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tools.map(({ icon: Icon, title, body, href }) => (
              <li key={title}>
                <Link
                  href={href}
                  className="card group flex h-full flex-col gap-3 p-6 transition hover:-translate-y-0.5 hover:border-accent hover:shadow-pop"
                >
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-accent transition group-hover:bg-accent group-hover:text-white">
                    <Icon className="size-6" aria-hidden="true" />
                  </span>
                  <h3 className="text-lg font-bold">{title}</h3>
                  <p className="text-sm leading-relaxed text-muted">{body}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* How it works + verdicts */}
        <section className="mx-auto grid max-w-6xl gap-8 px-4 pt-20 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight">{t("stepsTitle")}</h2>
            <ol className="mt-8 flex flex-col gap-6">
              {[1, 2, 3].map((n) => (
                <li key={n} className="flex gap-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-base font-bold text-white">
                    {n}
                  </span>
                  <div>
                    <h3 className="font-bold">{t(`step${n}Title`)}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{t(`step${n}Body`)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="card flex flex-col gap-4 p-6 sm:p-8">
            <h2 className="text-xl font-bold">{t("verdictTitle")}</h2>
            <div className="flex items-start gap-3 rounded-xl bg-success-soft p-4">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
              <p className="text-sm">
                <strong className="text-success">GO</strong> — {t("verdictGo")}
              </p>
            </div>
            <div className="flex items-start gap-3 rounded-xl bg-warning-soft p-4">
              <CircleHelp className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
              <p className="text-sm">
                <strong className="text-warning">MAYBE</strong> — {t("verdictMaybe")}
              </p>
            </div>
            <div className="flex items-start gap-3 rounded-xl bg-danger-soft p-4">
              <XCircle className="mt-0.5 size-5 shrink-0 text-danger" aria-hidden="true" />
              <p className="text-sm">
                <strong className="text-danger">NO-GO</strong> — {t("verdictNoGo")}
              </p>
            </div>
          </div>
        </section>

        {/* Trust */}
        <section className="mx-auto max-w-6xl px-4 pt-20">
          <div className="rounded-3xl bg-accent px-6 py-10 text-white sm:px-10">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{t("trustTitle")}</h2>
            <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {trust.map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex flex-col gap-2">
                  <Icon className="size-7 opacity-90" aria-hidden="true" />
                  <h3 className="font-bold">{title}</h3>
                  <p className="text-sm leading-relaxed opacity-85">{body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto max-w-3xl px-4 pt-20">
          <h2 className="mb-6 text-center text-3xl font-extrabold tracking-tight">{t("faqTitle")}</h2>
          <div className="flex flex-col gap-3">
            {faqs.map(({ q, a }) => (
              <details key={q} className="card group p-0">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 font-semibold [&::-webkit-details-marker]:hidden">
                  {q}
                  <ChevronDown
                    className="size-5 shrink-0 text-muted transition group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="px-5 pb-5 text-sm leading-relaxed text-muted">{a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section className="mx-auto max-w-6xl px-4 pt-20">
          <div className="card hero-glow flex flex-col items-center gap-5 px-6 py-12 text-center">
            <h2 className="max-w-xl text-2xl font-extrabold tracking-tight sm:text-3xl">{t("ctaTitle")}</h2>
            <p className="max-w-lg text-muted">{t("ctaBody")}</p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/account" className="btn btn-primary min-h-12 px-6 text-base">
                <Send className="size-5" aria-hidden="true" />
                {t("ctaPrimary")}
              </Link>
              <Link href="/admissions" className="btn btn-secondary min-h-12 px-6 text-base">
                {t("ctaSecondary")}
              </Link>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
