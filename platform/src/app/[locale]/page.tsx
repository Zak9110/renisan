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
  Megaphone,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Tag,
  WifiOff,
  XCircle,
} from "lucide-react";
import { pickText, type Locale } from "@/i18n/config";
import { Link } from "@/i18n/navigation";
import { NavBar } from "@/components/NavBar";
import { AverageMeter } from "@/components/AverageMeter";
import { DeadlineChip } from "@/components/DeadlineChip";
import { OpportunityCover } from "@/components/OpportunityCover";
import { OPPORTUNITY_TYPES, typeIcon } from "@/components/opportunityMeta";
import { getDb } from "@/lib/db-singleton";
import { getHomeStats, type HomeStats } from "@/lib/home/stats";
import { fallbackVisualForType } from "@/lib/media";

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
  const to = await getTranslations("Opportunities");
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
  const verdicts = [
    { label: "GO", body: t("verdictGo"), icon: CheckCircle2, edge: "border-s-success", ink: "text-success" },
    {
      label: "MAYBE",
      body: t("verdictMaybe"),
      icon: CircleHelp,
      edge: "border-s-warning",
      ink: "text-warning",
    },
    { label: "NO-GO", body: t("verdictNoGo"), icon: XCircle, edge: "border-s-danger", ink: "text-danger" },
  ];
  const faqs = [1, 2, 3, 4, 5].map((n) => ({ q: t(`faq${n}Q`), a: t(`faq${n}A`) }));
  const featuredCategories = OPPORTUNITY_TYPES.slice(0, 6);
  const facts = stats
    ? [
        { value: nf.format(stats.programmes), label: t("statProgrammes") },
        { value: nf.format(stats.universities), label: t("statUniversities") },
        { value: nf.format(stats.openOpportunities), label: t("statOpportunities") },
      ]
    : [];

  return (
    <>
      <NavBar locale={locale} />
      <main id="main-content">
        <AverageMeter
          locale={locale}
          spread={stats?.cutoffSpread ?? { years: {}, series: {} }}
          intro={
            <>
              <p className="inline-flex items-center gap-2 self-start text-sm font-semibold text-gold-glaze">
                <ShieldCheck className="size-4" aria-hidden="true" />
                {t("badge")}
              </p>
              <h1 className="text-start text-4xl font-extrabold leading-[1.08] text-white sm:text-5xl lg:text-6xl rtl:leading-[1.45]">
                {t("heroTitleLead")} {t("heroTitleAccent")}
              </h1>
              <p className="max-w-xl text-start text-base leading-relaxed text-white/75 sm:text-lg">
                {t("heroSubtitle")}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/opportunities"
                  className="btn min-h-12 bg-white px-6 text-base text-lapis-night hover:bg-white/90"
                >
                  <Search className="size-5" aria-hidden="true" />
                  {t("ctaBrowse")}
                </Link>
                <Link href="/guides" className="btn btn-on-dark min-h-12 px-5 text-base">
                  {t("ctaGuides")}
                </Link>
              </div>
              {facts.length > 0 && (
                <dl className="mt-2 grid max-w-xl grid-cols-3 border-t border-white/12 pt-5">
                  {facts.map((f, i) => (
                    <div key={f.label} className={i ? "border-s border-white/12 ps-4" : "pe-4"}>
                      <dt className="text-xs font-medium text-white/60 sm:text-sm">{f.label}</dt>
                      <dd className="font-display mt-1 text-2xl font-bold tabular-nums text-white sm:text-3xl">
                        {f.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </>
          }
        />

        {/* Closing soon */}
        <section className="mx-auto max-w-6xl px-4 pt-16 sm:pt-20">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-3xl font-extrabold sm:text-4xl">{t("closingTitle")}</h2>
              <p className="mt-1.5 text-muted">{t("closingSubtitle")}</p>
            </div>
            <Link href="/opportunities" className="btn btn-secondary">
              {tc("viewAll")}
              <ArrowRight className="flip-rtl size-4" aria-hidden="true" />
            </Link>
          </div>
          {stats && stats.closingSoon.length > 0 ? (
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {stats.closingSoon.map((o) => {
                const Icon = typeIcon[o.type] ?? Sparkles;
                return (
                  <li key={o.id}>
                    <Link
                      href={`/opportunities/${o.id}`}
                      className="card-3d group flex h-full flex-col overflow-hidden"
                    >
                      <OpportunityCover
                        imageUrl={o.imageUrl}
                        type={o.type}
                        alt={pickText(o.title, locale as Locale)}
                        mediaCount={o.mediaCount}
                      >
                        <div className="absolute inset-x-2.5 top-2.5 flex items-start justify-between gap-1.5">
                          <span className="glass-pill chip text-[11px]">
                            <Icon className="size-3.5" aria-hidden="true" />
                            {tc(`type_${o.type}`)}
                          </span>
                          <DeadlineChip
                            deadline={o.deadline}
                            rolling={o.rolling}
                            estimated={o.deadlineStatus === "estimated"}
                            glass
                          />
                        </div>
                      </OpportunityCover>
                      <div className="flex flex-1 flex-col gap-3 p-4">
                        <div className="flex flex-1 flex-col gap-1">
                          <h3 className="line-clamp-2 text-start font-bold leading-snug group-hover:text-accent">
                            <bdi>{pickText(o.title, locale as Locale)}</bdi>
                          </h3>
                          <p className="line-clamp-1 text-start text-xs font-medium text-muted">
                            <bdi>{o.providerName}</bdi>
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          {o.status === "in_review" && (
                            <span className="chip bg-warning-soft text-warning">
                              <ShieldAlert className="size-3" aria-hidden="true" />
                              {to("unverifiedBadge")}
                            </span>
                          )}
                          {o.fundingType && (
                            <span className="chip bg-gold-soft text-gold">
                              {tc(`funding_${o.fundingType}`)}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="card-3d flex flex-col items-start gap-3 p-6 text-sm text-muted">
              <p>{t("closingEmpty")}</p>
              <Link href="/opportunities" className="btn btn-primary">
                {t("ctaBrowse")}
              </Link>
            </div>
          )}
        </section>

        {/* Explore by category */}
        <section className="mx-auto max-w-6xl px-4 pt-16 sm:pt-20">
          <div className="mb-7">
            <h2 className="text-3xl font-extrabold sm:text-4xl">{t("categoriesTitle")}</h2>
            <p className="mt-1.5 text-muted">{t("categoriesSubtitle")}</p>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {featuredCategories.map((type) => {
              const Icon = typeIcon[type] ?? Sparkles;
              return (
                <li key={type}>
                  <Link
                    href={`/opportunities?type=${type}`}
                    className="group relative block aspect-[4/5] overflow-hidden rounded-2xl bg-lapis-deep focus-visible:outline-offset-4"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- local category visual */}
                    <img
                      src={fallbackVisualForType(type)}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-lapis-night via-lapis-night/30 to-transparent"
                    />
                    <span className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 text-white">
                      <span className="flex min-w-0 items-center gap-2">
                        <Icon className="size-4 shrink-0 text-gold-glaze" aria-hidden="true" />
                        <span className="truncate text-sm font-bold">{tc(`type_${type}`)}</span>
                      </span>
                      <ArrowRight
                        className="flip-rtl size-4 shrink-0 opacity-60 transition group-hover:opacity-100"
                        aria-hidden="true"
                      />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Tools: one ruled grid instead of six floating cards */}
        <section className="mx-auto max-w-6xl px-4 pt-16 sm:pt-24">
          <div className="mb-8 max-w-2xl">
            <h2 className="text-3xl font-extrabold sm:text-4xl">{t("toolsTitle")}</h2>
            <p className="mt-2 text-muted">{t("toolsSubtitle")}</p>
          </div>
          <ul className="grid border-s border-t border-border sm:grid-cols-2 lg:grid-cols-3">
            {tools.map(({ icon: Icon, title, body, href }) => (
              <li key={title} className="border-b border-e border-border">
                <Link
                  href={href}
                  className="group flex h-full flex-col gap-3 p-6 transition-colors hover:bg-surface sm:p-7"
                >
                  <Icon className="size-6 text-accent" aria-hidden="true" />
                  <h3 className="flex items-center gap-2 text-lg font-bold group-hover:text-accent">
                    {title}
                    <ArrowRight
                      className="flip-rtl size-4 opacity-0 transition group-hover:opacity-100"
                      aria-hidden="true"
                    />
                  </h3>
                  <p className="text-sm leading-relaxed text-muted">{body}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* How it works (a real sequence) + explained verdicts */}
        <section className="mx-auto grid max-w-6xl gap-10 px-4 pt-16 sm:pt-24 lg:grid-cols-[1fr_1fr] lg:gap-14">
          <div>
            <h2 className="text-3xl font-extrabold sm:text-4xl">{t("stepsTitle")}</h2>
            <ol className="mt-8 flex flex-col">
              {[1, 2, 3].map((n) => (
                <li key={n} className="relative flex gap-5 pb-8 last:pb-0">
                  {n < 3 && (
                    <span aria-hidden="true" className="absolute start-5 top-11 bottom-1 w-px bg-border" />
                  )}
                  <span className="font-display flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-accent text-base font-extrabold text-accent">
                    {n}
                  </span>
                  <div className="pt-1.5">
                    <h3 className="font-bold">{t(`step${n}Title`)}</h3>
                    <p className="mt-1 max-w-md text-sm leading-relaxed text-muted">{t(`step${n}Body`)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="flex flex-col gap-4">
            <h2 className="text-2xl font-extrabold sm:text-3xl">{t("verdictTitle")}</h2>
            <ul className="flex flex-col gap-3">
              {verdicts.map(({ label, body, icon: Icon, edge, ink }) => (
                <li
                  key={label}
                  className={`flex items-start gap-4 rounded-xl border border-s-4 border-border bg-surface p-4 shadow-card ${edge}`}
                >
                  <span className={`flex shrink-0 items-center gap-1.5 text-sm font-extrabold ${ink}`}>
                    <Icon className="size-5" aria-hidden="true" />
                    {label}
                  </span>
                  <p className="text-sm leading-relaxed text-text first-letter:uppercase">{body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Trust: the lapis wall again, quieter */}
        <section className="mx-auto max-w-6xl px-4 pt-16 sm:pt-24">
          <div className="mesh-band relative isolate overflow-hidden rounded-3xl">
            <div aria-hidden="true" className="brick-texture absolute inset-0 -z-10" />
            <div className="frieze" aria-hidden="true" />
            <div className="px-6 py-10 sm:px-10 sm:py-12">
              <h2 className="text-3xl font-extrabold text-white sm:text-4xl">{t("trustTitle")}</h2>
              <ul className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0">
                {trust.map(({ icon: Icon, title, body }, i) => (
                  <li
                    key={title}
                    className={`flex flex-col gap-2 ${i ? "lg:border-s lg:border-white/12 lg:ps-6" : ""} lg:pe-6`}
                  >
                    <Icon className="size-6 text-gold-glaze" aria-hidden="true" />
                    <h3 className="mt-1 font-bold text-white">{title}</h3>
                    <p className="text-sm leading-relaxed text-white/75">{body}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto grid max-w-6xl gap-8 px-4 pt-16 sm:pt-24 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
          <h2 className="text-3xl font-extrabold sm:text-4xl lg:sticky lg:top-28 lg:self-start">
            {t("faqTitle")}
          </h2>
          <div className="border-t border-border">
            {faqs.map(({ q, a }) => (
              <details key={q} className="group border-b border-border">
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 text-start font-bold transition-colors hover:text-accent [&::-webkit-details-marker]:hidden">
                  {q}
                  <ChevronDown
                    className="size-5 shrink-0 text-muted transition-transform duration-200 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="max-w-2xl pb-5 text-sm leading-relaxed text-muted">{a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Final call to action */}
        <section className="mx-auto max-w-6xl px-4 pt-16 sm:pt-24">
          <div className="card-3d flex flex-col items-start justify-between gap-6 overflow-hidden p-7 sm:p-10 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <h2 className="text-2xl font-extrabold sm:text-3xl">{t("ctaTitle")}</h2>
              <p className="mt-2 text-muted">{t("ctaBody")}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/account" className="btn btn-primary min-h-12 px-6 text-base">
                <Send className="flip-rtl size-5" aria-hidden="true" />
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
