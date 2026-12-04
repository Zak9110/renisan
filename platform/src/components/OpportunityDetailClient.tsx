"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  CalendarPlus,
  CheckCircle2,
  CircleHelp,
  ExternalLink,
  FileText,
  Flag,
  Globe2,
  GraduationCap,
  Languages,
  Share2,
  ShieldCheck,
  Sparkles,
  Wallet,
  XCircle,
} from "lucide-react";
import { pickText, type Locale } from "@/i18n/config";
import { Link } from "@/i18n/navigation";
import { baghdadDate, daysUntil, formatDate } from "@/lib/dates";
import { DeadlineChip } from "./DeadlineChip";
import { fieldLabel, reasonText } from "./matchText";
import { typeIcon, typeTone } from "./opportunityMeta";

interface MatchReasonDto {
  field: string;
  outcome: "pass" | "fail" | "unknown";
  mandatory: boolean;
  code: string;
  explanation?: Record<string, string | undefined> | null;
}

export interface OpportunityDetailProps {
  locale: Locale;
  opportunity: {
    id: string;
    type: string;
    title: Record<string, string | undefined>;
    summary?: Record<string, string | undefined> | null;
    notes?: Record<string, string | undefined> | null;
    requiredDocuments?: Record<string, string | undefined> | null;
    languageRequirements?: Record<string, string | undefined> | null;
    providerName: string;
    sourceUrl: string;
    applyUrl?: string | null;
    deadline?: string | null;
    deadlineStatus: string;
    rolling: boolean;
    iraqiEligibility: "yes" | "no" | "unclear";
    fundingType?: string | null;
    levels?: string[];
    countries?: string[];
    verifiedAt?: string | null;
    lastCheckedAt?: string | null;
  };
  match: {
    verdict: "GO" | "MAYBE" | "NO_GO";
    reasons: MatchReasonDto[];
    missing: string[];
  } | null;
  expired: boolean;
  similar: {
    id: string;
    title: Record<string, string | undefined>;
    providerName: string;
    deadline?: string | null;
    deadlineStatus?: string | null;
    rolling: boolean;
  }[];
}

const verdictStyle = {
  GO: { cls: "bg-success-soft text-success border-success/30", icon: CheckCircle2 },
  MAYBE: { cls: "bg-warning-soft text-warning border-warning/30", icon: CircleHelp },
  NO_GO: { cls: "bg-danger-soft text-danger border-danger/30", icon: XCircle },
} as const;

/** Localized country name for ISO codes; free-text names (e.g. from the importer) pass through unchanged. */
function regionName(c: string, locale: string): string {
  if (!/^(?:[A-Za-z]{2}|\d{3})$/.test(c)) return c;
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(c.toUpperCase()) ?? c;
  } catch {
    return c;
  }
}

/** One all-day calendar event for the deadline, built on the device (nothing is uploaded). */
function buildIcs(id: string, title: string, deadline: Date, url: string) {
  const d = baghdadDate(deadline).replace(/-/g, "");
  const stamp = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
  const esc = (s: string) => s.replace(/[\\,;]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Renisan//Deadline//EN",
    "BEGIN:VEVENT",
    `UID:${id}@renisan`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${d}`,
    `SUMMARY:${esc(title)}`,
    `URL:${url}`,
    "BEGIN:VALARM",
    "TRIGGER:-P7D",
    "ACTION:DISPLAY",
    `DESCRIPTION:${esc(title)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export function OpportunityDetailClient({
  locale,
  opportunity,
  match,
  expired,
  similar,
}: OpportunityDetailProps) {
  const t = useTranslations("Opportunities");
  const tc = useTranslations("Common");
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [reason, setReason] = useState<"scam" | "expired" | "wrong_info" | "other">("wrong_info");
  const [note, setNote] = useState("");
  const [reportMsg, setReportMsg] = useState<string | null>(null);

  const title = pickText(opportunity.title, locale);
  const summary = pickText(opportunity.summary, locale);
  const notes = pickText(opportunity.notes, locale);
  const requiredDocs = pickText(opportunity.requiredDocuments, locale);
  const languageReqs = pickText(opportunity.languageRequirements, locale);
  const Icon = typeIcon[opportunity.type] ?? Sparkles;
  const verdict = match ? verdictStyle[match.verdict] : null;
  const confirmedDeadline =
    !opportunity.rolling && opportunity.deadline && opportunity.deadlineStatus === "confirmed"
      ? new Date(opportunity.deadline)
      : null;
  const days = daysUntil(opportunity.deadline);

  const formattedDeadline = opportunity.rolling
    ? t("rollingLabel")
    : opportunity.deadline
      ? formatDate(opportunity.deadline, locale, "long")
      : "—";

  const verifiedDate = opportunity.lastCheckedAt || opportunity.verifiedAt;
  const formattedVerified = verifiedDate ? formatDate(verifiedDate, locale) : null;

  const handleSave = async () => {
    setNotice(null);
    const res = await fetch("/api/tracker", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ opportunityId: opportunity.id, state: "saved" }),
    });
    if (res.status === 401) setNotice(t("signInToSave"));
    if (res.ok) setSaved(true);
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // cancelled: fall back to copying
      }
    }
    await navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCalendar = () => {
    if (!confirmedDeadline) return;
    const ics = buildIcs(opportunity.id, title, confirmedDeadline, window.location.href);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "renisan-deadline.ics";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 1000);
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportMsg(null);
    const res = await fetch(`/api/opportunities/${opportunity.id}/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason, note }),
    });
    if (res.ok) {
      setNote("");
      setReportMsg(t("reportSent"));
    } else if (res.status === 409) {
      setReportMsg(t("reportDuplicate"));
    }
  };

  const facts: { icon: typeof Icon; label: string; value: string }[] = [
    { icon: Sparkles, label: t("factType"), value: tc(`type_${opportunity.type}`) },
    ...(opportunity.fundingType
      ? [{ icon: Wallet, label: t("fundingLabel"), value: tc(`funding_${opportunity.fundingType}`) }]
      : []),
    ...(opportunity.levels && opportunity.levels.length > 0
      ? [
          {
            icon: GraduationCap,
            label: t("factLevels"),
            value: opportunity.levels.map((l) => (tc.has(`level_${l}`) ? tc(`level_${l}`) : l)).join(" · "),
          },
        ]
      : []),
    ...(opportunity.countries && opportunity.countries.length > 0
      ? [
          {
            icon: Globe2,
            label: t("factCountries"),
            value: opportunity.countries
              .map((c) => regionName(c, locale))
              .join(" · "),
          },
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/opportunities"
        className="inline-flex min-h-11 items-center gap-2 self-start text-sm font-medium text-accent hover:underline"
      >
        <ArrowLeft className="flip-rtl size-4" aria-hidden="true" />
        {t("backToFeed")}
      </Link>

      {expired && (
        <div className="flex items-start gap-3 rounded-2xl border border-warning/30 bg-warning-soft p-4 text-start text-sm font-medium">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
          {t("detailExpired")}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <article className="card flex flex-col gap-5 p-6 sm:p-8">
            <div className="flex items-start gap-4">
              <span
                className={`flex size-14 shrink-0 items-center justify-center rounded-2xl ${typeTone[opportunity.type] ?? "bg-surface-2"}`}
              >
                <Icon className="size-7" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h1 className="text-start text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
                  <bdi>{title}</bdi>
                </h1>
                <p className="mt-1.5 text-start text-muted">
                  <bdi>{opportunity.providerName}</bdi>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {!expired && (
                <DeadlineChip
                  deadline={opportunity.deadline}
                  rolling={opportunity.rolling}
                  estimated={opportunity.deadlineStatus === "estimated"}
                />
              )}
              {opportunity.fundingType && (
                <span className="chip bg-gold-soft text-gold">
                  {tc(`funding_${opportunity.fundingType}`)}
                </span>
              )}
              <span
                className={`chip ${
                  opportunity.iraqiEligibility === "yes"
                    ? "bg-success-soft text-success"
                    : opportunity.iraqiEligibility === "no"
                      ? "bg-danger-soft text-danger"
                      : "bg-surface-2 text-muted"
                }`}
              >
                {opportunity.iraqiEligibility === "yes"
                  ? t("iraqiYes")
                  : opportunity.iraqiEligibility === "no"
                    ? t("iraqiNo")
                    : t("iraqiUnclear")}
              </span>
            </div>

            {summary && <p className="text-start leading-relaxed">{summary}</p>}
            {notes && <p className="text-start text-sm leading-relaxed text-muted">{notes}</p>}
          </article>

          {match && verdict && (
            <section
              className={`card border p-6 ${verdict.cls.split(" ").find((c) => c.startsWith("border-")) ?? ""}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold">{t("yourMatch")}</h2>
                <span className={`chip ${verdict.cls}`}>
                  <verdict.icon className="size-4" aria-hidden="true" />
                  {match.verdict === "GO"
                    ? t("verdictGo")
                    : match.verdict === "MAYBE"
                      ? t("verdictMaybe")
                      : t("verdictNoGo")}
                </span>
              </div>
              {match.reasons.length > 0 && (
                <ul className="mt-4 flex flex-col gap-2">
                  {match.reasons.map((r, idx) => (
                    <li key={`${r.code}-${idx}`} className="flex items-start gap-2.5 text-sm">
                      {r.outcome === "pass" ? (
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                      ) : r.outcome === "fail" ? (
                        <XCircle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" />
                      ) : (
                        <CircleHelp className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
                      )}
                      {reasonText(r, locale, tc)}
                    </li>
                  ))}
                </ul>
              )}
              {match.missing.length > 0 && (
                <div className="mt-4 rounded-xl bg-surface-2 p-4 text-sm">
                  <p className="font-semibold">{t("missingTitle")}</p>
                  <p className="mt-1 text-muted">{match.missing.map((f) => fieldLabel(f, tc)).join(" · ")}</p>
                  <Link
                    href="/account"
                    className="mt-2 inline-flex font-semibold text-accent hover:underline"
                  >
                    {t("completeProfile")}
                  </Link>
                </div>
              )}
            </section>
          )}
          {!match && (
            <section className="card flex flex-wrap items-center justify-between gap-3 p-5">
              <p className="text-sm text-muted">{t("matchPrompt")}</p>
              <Link href="/account" className="btn btn-secondary">
                {t("completeProfile")}
              </Link>
            </section>
          )}

          {(requiredDocs || languageReqs) && (
            <section className="card grid gap-6 p-6 sm:grid-cols-2">
              {requiredDocs && (
                <div className="flex flex-col gap-2">
                  <h2 className="flex items-center gap-2 font-bold">
                    <FileText className="size-5 text-accent" aria-hidden="true" />
                    {t("requiredDocs")}
                  </h2>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-muted">{requiredDocs}</p>
                </div>
              )}
              {languageReqs && (
                <div className="flex flex-col gap-2">
                  <h2 className="flex items-center gap-2 font-bold">
                    <Languages className="size-5 text-accent" aria-hidden="true" />
                    {t("languageReqs")}
                  </h2>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-muted">{languageReqs}</p>
                </div>
              )}
            </section>
          )}

          {similar.length > 0 && (
            <section>
              <h2 className="mb-3 text-start text-lg font-bold">{t("similarTitle")}</h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {similar.map((s) => (
                  <li key={s.id}>
                    <Link
                      href={`/opportunities/${s.id}`}
                      className="card flex h-full flex-col gap-2 p-4 transition hover:border-accent"
                    >
                      <span className="font-semibold">
                        <bdi>{pickText(s.title, locale)}</bdi>
                      </span>
                      <span className="text-xs text-muted">
                        <bdi>{s.providerName}</bdi>
                      </span>
                      <DeadlineChip
                        deadline={s.deadline}
                        rolling={s.rolling}
                        estimated={s.deadlineStatus === "estimated"}
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* Key facts + actions */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
          <div className="card flex flex-col gap-5 p-5">
            <div className="rounded-xl bg-surface-2 p-4 text-center">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">{t("deadlineLabel")}</p>
              <p className="mt-1 text-lg font-extrabold">{formattedDeadline}</p>
              {!opportunity.rolling && days != null && days >= 0 && !expired && (
                <p className="mt-0.5 text-sm text-muted">
                  {days === 0 ? tc("closesToday") : tc("daysLeft", { count: days })}
                  {opportunity.deadlineStatus === "estimated" ? ` · ${tc("estimated")}` : ""}
                </p>
              )}
            </div>

            <dl className="flex flex-col gap-3 text-sm">
              {facts.map(({ icon: FactIcon, label, value }) => (
                <div key={label} className="flex items-start gap-3">
                  <FactIcon className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden="true" />
                  <div>
                    <dt className="text-xs text-muted">{label}</dt>
                    <dd className="font-medium">{value}</dd>
                  </div>
                </div>
              ))}
              {formattedVerified && (
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                  <div>
                    <dt className="text-xs text-muted">{t("lastVerified")}</dt>
                    <dd className="font-medium">{formattedVerified}</dd>
                  </div>
                </div>
              )}
            </dl>

            <div className="flex flex-col gap-2">
              <a
                href={opportunity.applyUrl || opportunity.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary min-h-12 text-base"
              >
                {t("applyButton")}
                <ExternalLink className="size-4" aria-hidden="true" />
              </a>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void handleSave()}
                  aria-pressed={saved}
                  className={`btn btn-secondary ${saved ? "text-accent" : ""}`}
                >
                  {saved ? (
                    <BookmarkCheck className="size-4" aria-hidden="true" />
                  ) : (
                    <Bookmark className="size-4" aria-hidden="true" />
                  )}
                  {saved ? t("savedLabel") : t("saveButton")}
                </button>
                <button type="button" onClick={() => void handleShare()} className="btn btn-secondary">
                  <Share2 className="size-4" aria-hidden="true" />
                  {copied ? t("linkCopied") : t("copyLink")}
                </button>
              </div>
              {confirmedDeadline && !expired && (
                <button type="button" onClick={handleCalendar} className="btn btn-ghost">
                  <CalendarPlus className="size-4" aria-hidden="true" />
                  {t("addToCalendar")}
                </button>
              )}
            </div>
            {notice && (
              <p role="status" className="rounded-xl bg-accent-soft p-3 text-sm text-accent">
                {notice}
              </p>
            )}
          </div>

          <details className="card p-5">
            <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold [&::-webkit-details-marker]:hidden">
              <Flag className="size-4 text-danger" aria-hidden="true" />
              {t("reportTitle")}
            </summary>
            <form onSubmit={handleReport} className="mt-4 flex flex-col gap-3">
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value as typeof reason)}
                aria-label={t("reportTitle")}
                className="field text-sm"
              >
                <option value="scam">{t("reportReasonScam")}</option>
                <option value="expired">{t("reportReasonExpired")}</option>
                <option value="wrong_info">{t("reportReasonWrong")}</option>
                <option value="other">{t("reportReasonOther")}</option>
              </select>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t("reportNotePlaceholder")}
                aria-label={t("reportNotePlaceholder")}
                className="field py-2.5 text-sm"
              />
              <button type="submit" className="btn btn-secondary">
                {t("reportSubmit")}
              </button>
              {reportMsg && (
                <p role="status" className="text-start text-sm text-accent">
                  {reportMsg}
                </p>
              )}
            </form>
          </details>
        </aside>
      </div>
    </div>
  );
}
