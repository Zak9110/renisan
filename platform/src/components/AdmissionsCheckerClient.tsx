"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  AlertTriangle,
  Building2,
  Check,
  ChevronDown,
  ExternalLink,
  Info,
  Link2,
  MapPin,
  Search,
  SlidersHorizontal,
  Target,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { pickText, type Locale } from "@/i18n/config";

interface I18nMap {
  ar?: string;
  ckb?: string;
  kmr?: string;
  en?: string;
}

interface AdmissionItemDto {
  cutoffId: string;
  departmentId: string;
  college: I18nMap | null;
  department: I18nMap;
  system: "federal" | "krg" | "private";
  year: number;
  stream: string;
  gender: string;
  studyType: string;
  channel: string;
  minAverage: number;
  margin: number;
  band: "safe" | "target" | "reach";
  confidence: "high" | "medium" | "low";
  sourceUrl: string;
  sourceDate: string | null;
}

interface UniversityGroupDto {
  universityId: string;
  name: I18nMap;
  system: "federal" | "krg" | "private";
  governorate: string | null;
  items: AdmissionItemDto[];
}

interface AdmissionsResponseDto {
  counts: { safe: number; target: number; reach: number };
  totalMatches: number;
  totalUniversities: number;
  groups: UniversityGroupDto[];
  meta: {
    years: number[];
    governorates: string[];
  };
}

const STREAMS = ["all", "scientific", "literary", "applied", "vocational"] as const;
const ROWS_COLLAPSED = 6;
const UNIS_PER_PAGE = 12;

const bandStyle = {
  safe: {
    chip: "bg-success-soft text-success",
    orb: "bg-success-soft text-success",
    bar: "bg-success",
    icon: Trophy,
  },
  target: {
    chip: "bg-accent-soft text-accent",
    orb: "bg-accent-soft text-accent",
    bar: "bg-accent",
    icon: Target,
  },
  reach: {
    chip: "bg-warning-soft text-warning",
    orb: "bg-warning-soft text-warning",
    bar: "bg-warning",
    icon: TrendingUp,
  },
} as const;

export function AdmissionsCheckerClient({
  locale,
  initialQuery = "",
}: {
  locale: Locale;
  initialQuery?: string;
}) {
  const t = useTranslations("Admissions");
  const tc = useTranslations("Common");
  const [sp] = useState(() => new URLSearchParams(initialQuery));

  const initialSystem = sp.get("system");
  const initialStream = sp.get("stream");
  const [average, setAverage] = useState(sp.get("average") ?? "92");
  const [system, setSystem] = useState<"all" | "federal" | "krg">(
    initialSystem === "federal" || initialSystem === "krg" ? initialSystem : "all",
  );
  const [stream, setStream] = useState(
    initialStream && (STREAMS as readonly string[]).includes(initialStream) ? initialStream : "scientific",
  );
  const [governorate, setGovernorate] = useState(sp.get("gov") ?? "all");
  const [gender, setGender] = useState<"both" | "male" | "female">("both");
  const [studyType, setStudyType] = useState("all");
  const [channel, setChannel] = useState("all");
  const [query, setQuery] = useState("");
  const [includeReach, setIncludeReach] = useState(sp.get("reach") === "1");
  const [moreOpen, setMoreOpen] = useState(false);

  const [data, setData] = useState<AdmissionsResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [openUnis, setOpenUnis] = useState<Set<string> | null>(null);
  const [expandedUnis, setExpandedUnis] = useState<Set<string>>(new Set());
  const [visibleUnis, setVisibleUnis] = useState(UNIS_PER_PAGE);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    const avgNum = Number(average);
    const validAvg = Number.isFinite(avgNum) && avgNum >= 0 && avgNum <= 115 ? avgNum : 90;

    const params = new URLSearchParams({
      average: String(validAvg),
      system,
      stream,
      governorate,
      gender,
      studyType,
      channel,
      locale,
      includeReach: includeReach ? "1" : "0",
    });
    if (query.trim()) params.set("q", query.trim());

    const timer = setTimeout(() => {
      fetch(`/api/admissions?${params.toString()}`)
        .then((res) => (res.ok ? (res.json() as Promise<AdmissionsResponseDto>) : null))
        .then((json) => {
          if (!active) return;
          setData(json);
          setLoading(false);
          setOpenUnis(null);
          setVisibleUnis(UNIS_PER_PAGE);
        })
        .catch(() => {
          if (active) setLoading(false);
        });
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [average, system, stream, governorate, gender, studyType, channel, query, includeReach, locale]);

  // Shareable link: the main inputs live in the address bar.
  useEffect(() => {
    const params = new URLSearchParams({ average, system, stream });
    if (governorate !== "all") params.set("gov", governorate);
    if (includeReach) params.set("reach", "1");
    // history.replaceState updates the address bar without a server round trip per keystroke.
    window.history.replaceState(window.history.state, "", `${window.location.pathname}?${params.toString()}`);
  }, [average, system, stream, governorate, includeReach]);

  const label = (prefix: string, value: string) => {
    const key = `${prefix}${value.charAt(0).toUpperCase()}${value.slice(1)}`;
    return t.has(key) ? t(key) : value;
  };
  // Sub-streams arrive as "scientific-applied"
  const streamLabel = (v: string) =>
    v
      .split("-")
      .map((p) => label("stream", p))
      .join(" / ");
  const studyLabel = (v: string) => label("study", v);
  const channelLabel = (v: string) => label("channel", v);

  const confidenceLabel = (c: "high" | "medium" | "low") => {
    if (c === "high") return t("confidenceHigh");
    if (c === "medium") return t("confidenceMedium");
    return t("confidenceLow");
  };

  // First three universities start open; after that the user decides.
  const isUniOpen = (id: string, index: number) => (openUnis ? openUnis.has(id) : index < 3);
  const toggleUni = (id: string, index: number) => {
    const groups = data?.groups ?? [];
    const current = openUnis ?? new Set(groups.slice(0, 3).map((g) => g.universityId));
    const next = new Set(current);
    if (isUniOpen(id, index)) next.delete(id);
    else next.add(id);
    setOpenUnis(next);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard blocked: nothing to do
    }
  };

  const avgNum = Number(average);

  return (
    <div className="flex flex-col gap-6">
      {/* Hard rule: prominent indicative-only disclaimer */}
      <div
        role="note"
        className="flex items-start gap-3 rounded-2xl border border-warning/30 bg-warning-soft p-4 text-start text-sm font-medium text-text"
      >
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
        <p>{t("indicativeNotice")}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
        {/* Inputs */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-22 lg:self-start">
          <section className="card-3d flex flex-col gap-5 p-5">
            <label className="flex flex-col gap-2 text-start text-sm">
              <span className="font-semibold">{t("averageLabel")}</span>
              <input
                type="number"
                inputMode="decimal"
                min={40}
                max={110}
                step="0.01"
                value={average}
                onChange={(e) => setAverage(e.target.value)}
                className="field min-h-16 text-center text-3xl font-extrabold tabular-nums"
              />
              <input
                type="range"
                min={50}
                max={110}
                step={0.5}
                value={Number.isFinite(avgNum) ? Math.min(110, Math.max(50, avgNum)) : 90}
                onChange={(e) => setAverage(e.target.value)}
                aria-label={t("averageLabel")}
                className="w-full accent-[var(--color-accent)]"
              />
            </label>

            <div className="flex flex-col gap-2 text-sm">
              <span className="font-semibold">{t("systemLabel")}</span>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-surface-2 p-1" role="radiogroup">
                {(["all", "federal", "krg"] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    role="radio"
                    aria-checked={system === s}
                    onClick={() => setSystem(s)}
                    className={`min-h-10 rounded-lg px-2 text-xs font-semibold transition ${
                      system === s ? "bg-surface text-accent shadow-card" : "text-muted hover:text-text"
                    }`}
                  >
                    {s === "all"
                      ? t("systemAllShort")
                      : s === "federal"
                        ? t("systemFederalShort")
                        : t("systemKrgShort")}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex flex-col gap-2 text-start text-sm">
              <span className="font-semibold">{t("streamLabel")}</span>
              <select value={stream} onChange={(e) => setStream(e.target.value)} className="field">
                <option value="all">{t("streamAll")}</option>
                <option value="scientific">{t("streamScientific")}</option>
                <option value="literary">{t("streamLiterary")}</option>
                <option value="applied">{t("streamApplied")}</option>
                <option value="vocational">{t("streamVocational")}</option>
              </select>
            </label>

            <label className="flex flex-col gap-2 text-start text-sm">
              <span className="font-semibold">{t("governorateLabel")}</span>
              <select value={governorate} onChange={(e) => setGovernorate(e.target.value)} className="field">
                <option value="all">{t("allGovernorates")}</option>
                {(data?.meta.governorates ?? []).map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => setMoreOpen((o) => !o)}
              aria-expanded={moreOpen}
              className="flex min-h-10 items-center justify-between gap-2 text-sm font-semibold text-accent"
            >
              <span className="flex items-center gap-2">
                <SlidersHorizontal className="size-4" aria-hidden="true" />
                {t("moreFilters")}
              </span>
              <ChevronDown
                className={`size-4 transition ${moreOpen ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
            </button>

            {moreOpen && (
              <div className="animate-fade-up flex flex-col gap-4">
                <label className="flex flex-col gap-2 text-start text-sm">
                  <span className="font-semibold">{t("studyTypeLabel")}</span>
                  <select value={studyType} onChange={(e) => setStudyType(e.target.value)} className="field">
                    <option value="all">{t("studyAll")}</option>
                    <option value="morning">{t("studyMorning")}</option>
                    <option value="parallel">{t("studyParallel")}</option>
                    <option value="evening">{t("studyEvening")}</option>
                  </select>
                </label>
                <label className="flex flex-col gap-2 text-start text-sm">
                  <span className="font-semibold">{t("channelLabel")}</span>
                  <select value={channel} onChange={(e) => setChannel(e.target.value)} className="field">
                    <option value="all">{t("channelAll")}</option>
                    <option value="general">{t("channelGeneral")}</option>
                    <option value="distinguished">{t("channelDistinguished")}</option>
                  </select>
                </label>
                <label className="flex flex-col gap-2 text-start text-sm">
                  <span className="font-semibold">{t("genderLabel")}</span>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as "both" | "male" | "female")}
                    className="field"
                  >
                    <option value="both">{t("genderBoth")}</option>
                    <option value="male">{t("genderMale")}</option>
                    <option value="female">{t("genderFemale")}</option>
                  </select>
                </label>
              </div>
            )}

            <label className="flex min-h-11 cursor-pointer items-start gap-3 text-start text-sm">
              <input
                type="checkbox"
                className="mt-1 accent-[var(--color-accent)]"
                checked={includeReach}
                onChange={(e) => setIncludeReach(e.target.checked)}
              />
              <span>{t("includeReach")}</span>
            </label>
          </section>

          <details className="card p-4 text-start text-sm">
            <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold text-accent [&::-webkit-details-marker]:hidden">
              <Info className="size-4" aria-hidden="true" />
              {t("explainerTitle")}
            </summary>
            <div className="mt-3 flex flex-col gap-2 text-xs leading-relaxed text-muted">
              <p>{t("explainerFederal")}</p>
              <p>{t("explainerKrg")}</p>
              <div className="mt-1 flex flex-wrap gap-3">
                <a
                  href="https://dirasat.mohesr.gov.iq/download-center.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-accent underline"
                >
                  dirasat.mohesr.gov.iq
                  <ExternalLink className="size-3" aria-hidden="true" />
                </a>
                <a
                  href="https://gov.krd/mohe"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-accent underline"
                >
                  gov.krd/mohe
                  <ExternalLink className="size-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          </details>
        </aside>

        {/* Results */}
        <div className="flex min-w-0 flex-col gap-5">
          <div className="relative">
            <Search
              className="pointer-events-none absolute start-3.5 top-1/2 size-5 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("searchPlaceholder")}
              aria-label={t("searchPlaceholder")}
              className="field min-h-12 ps-11"
            />
          </div>

          {data && (
            <div className="grid grid-cols-3 gap-3">
              {(["safe", "target", "reach"] as const).map((band) => {
                const style = bandStyle[band];
                const Icon = style.icon;
                return (
                  <div key={band} className="card-3d flex flex-col gap-1 p-4 text-start">
                    <span className={`icon-3d size-10 ${style.orb}`}>
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <p className="mt-2 text-2xl font-extrabold tabular-nums sm:text-3xl">
                      {data.counts[band]}
                    </p>
                    <p className="text-xs font-semibold sm:text-sm">
                      {band === "safe" ? t("bandSafe") : band === "target" ? t("bandTarget") : t("bandReach")}
                    </p>
                    <p className="hidden text-xs text-muted sm:block">
                      {band === "safe"
                        ? t("bandSafeHint")
                        : band === "target"
                          ? t("bandTargetHint")
                          : t("bandReachHint")}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {data && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <p className="text-muted" aria-live="polite">
                {t("summaryLine", { programmes: data.totalMatches, universities: data.totalUniversities })}
              </p>
              <button
                type="button"
                onClick={() => void copyLink()}
                className="btn btn-ghost min-h-9 px-2 text-accent"
              >
                {copied ? (
                  <Check className="size-4" aria-hidden="true" />
                ) : (
                  <Link2 className="size-4" aria-hidden="true" />
                )}
                {copied ? t("linkCopied") : t("shareResults")}
              </button>
            </div>
          )}

          {loading ? (
            <div className="flex flex-col gap-4" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <div key={i} className="card flex flex-col gap-3 p-5">
                  <div className="skeleton h-5 w-1/2" />
                  <div className="skeleton h-14 w-full" />
                  <div className="skeleton h-14 w-full" />
                </div>
              ))}
            </div>
          ) : !data || data.groups.length === 0 ? (
            <div className="card flex flex-col items-center gap-3 p-10 text-center">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-surface-2 text-muted">
                <Search className="size-7" aria-hidden="true" />
              </span>
              <p className="max-w-md text-sm text-muted">{t("emptyResults")}</p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {data.groups.slice(0, visibleUnis).map((group, index) => {
                const open = isUniOpen(group.universityId, index);
                const showAll = expandedUnis.has(group.universityId);
                const rows = showAll ? group.items : group.items.slice(0, ROWS_COLLAPSED);
                return (
                  <section key={group.universityId} className="card-3d overflow-hidden text-start">
                    <button
                      type="button"
                      onClick={() => toggleUni(group.universityId, index)}
                      aria-expanded={open}
                      className="flex w-full items-center gap-3 p-4 text-start hover:bg-surface-2/60"
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                        <Building2 className="size-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h2 className="truncate text-base font-bold">
                          <bdi>{pickText(group.name, locale)}</bdi>
                        </h2>
                        <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
                          <span>
                            {group.system === "krg"
                              ? t("systemKrg")
                              : group.system === "federal"
                                ? t("systemFederal")
                                : group.system}
                          </span>
                          {group.governorate && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="size-3" aria-hidden="true" />
                              {group.governorate}
                            </span>
                          )}
                        </p>
                      </div>
                      <span className="chip bg-surface-2 text-text">
                        {t("programmesCount", { count: group.items.length })}
                      </span>
                      <ChevronDown
                        className={`size-5 shrink-0 text-muted transition ${open ? "rotate-180" : ""}`}
                        aria-hidden="true"
                      />
                    </button>

                    {open && (
                      <div className="flex flex-col gap-2 border-t border-border p-3 sm:p-4">
                        {rows.map((item) => {
                          const style = bandStyle[item.band];
                          // Margin bar: 0 at the cutoff, full at +10 points or more.
                          const fill = Math.max(4, Math.min(100, ((item.margin + 2) / 12) * 100));
                          return (
                            <div
                              key={item.cutoffId}
                              className="grid gap-3 rounded-xl border border-border bg-bg p-3 text-xs sm:grid-cols-[1fr_auto] sm:items-center"
                            >
                              <div className="flex min-w-0 flex-col gap-1">
                                <strong className="text-sm">
                                  <bdi>{pickText(item.department, locale)}</bdi>
                                </strong>
                                {item.college && (
                                  <span className="text-muted">
                                    <bdi>{pickText(item.college, locale)}</bdi>
                                  </span>
                                )}
                                <span className="text-muted">
                                  {item.year} · {streamLabel(item.stream)} · {studyLabel(item.studyType)} ·{" "}
                                  {channelLabel(item.channel)} ·{" "}
                                  <span className="font-medium text-text">
                                    {confidenceLabel(item.confidence)}
                                  </span>
                                </span>
                                <div className="mt-1 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-surface-2">
                                  <div
                                    className={`h-full rounded-full ${style.bar}`}
                                    style={{ inlineSize: `${fill}%` }}
                                  />
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-3">
                                <div className="text-end">
                                  <p className="text-muted">{t("cutoffLabel")}</p>
                                  <p className="text-lg font-extrabold tabular-nums">
                                    {item.minAverage.toFixed(2)}
                                  </p>
                                </div>
                                <span className={`chip ${style.chip}`}>
                                  {t("marginLabel")}:{" "}
                                  <span dir="ltr" className="tabular-nums">
                                    {item.margin >= 0 ? `+${item.margin.toFixed(2)}` : item.margin.toFixed(2)}
                                  </span>
                                </span>
                                <a
                                  href={item.sourceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="btn btn-ghost min-h-9 px-2 text-xs text-accent"
                                >
                                  {t("sourceLink")}
                                  <ExternalLink className="size-3.5" aria-hidden="true" />
                                </a>
                              </div>
                            </div>
                          );
                        })}
                        {group.items.length > ROWS_COLLAPSED && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedUnis((prev) => {
                                const next = new Set(prev);
                                if (next.has(group.universityId)) next.delete(group.universityId);
                                else next.add(group.universityId);
                                return next;
                              })
                            }
                            className="btn btn-ghost min-h-10 text-accent"
                          >
                            {showAll ? tc("showLess") : t("showAllProgrammes", { count: group.items.length })}
                            <ChevronDown
                              className={`size-4 transition ${showAll ? "rotate-180" : ""}`}
                              aria-hidden="true"
                            />
                          </button>
                        )}
                      </div>
                    )}
                  </section>
                );
              })}
              {data.groups.length > visibleUnis && (
                <button
                  type="button"
                  onClick={() => setVisibleUnis((n) => n + UNIS_PER_PAGE)}
                  className="btn btn-secondary min-h-12 self-center px-6"
                >
                  {t("showMoreUniversities", { count: data.groups.length - visibleUnis })}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
