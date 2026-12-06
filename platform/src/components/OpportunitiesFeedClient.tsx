"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  ExternalLink,
  FilterX,
  Globe2,
  HelpCircle,
  LayoutGrid,
  List as ListIcon,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  UserRound,
  XCircle,
} from "lucide-react";
import { pickText, type Locale } from "@/i18n/config";
import { Link } from "@/i18n/navigation";
import type { OpportunityMediaItem } from "@/lib/media";
import { regionName } from "@/lib/regions";
import { DeadlineChip } from "./DeadlineChip";
import { OpportunityCover } from "./OpportunityCover";
import { reasonText } from "./matchText";
import { OPPORTUNITY_TYPES, typeIcon } from "./opportunityMeta";

interface MatchReasonDto {
  field: string;
  outcome: "pass" | "fail" | "unknown";
  mandatory: boolean;
  code: string;
  explanation?: Record<string, string | undefined> | null;
}

interface OpportunityItemDto {
  opportunity: {
    id: string;
    type: string;
    title: Record<string, string | undefined>;
    summary?: Record<string, string | undefined> | null;
    providerName: string;
    sourceUrl: string;
    applyUrl?: string | null;
    imageUrl?: string | null;
    media?: OpportunityMediaItem[] | null;
    deadline?: string | null;
    deadlineStatus: string;
    rolling: boolean;
    status: string;
    iraqiEligibility: string;
    fundingType?: string | null;
    countries?: string[];
    verifiedAt?: string | null;
    sponsored?: boolean;
  };
  match: {
    verdict: "GO" | "MAYBE" | "NO_GO";
    reasons: MatchReasonDto[];
    missing: string[];
  } | null;
}

interface SimpleListDto {
  id: string;
  name: string;
}

type EligibleMode = "all" | "go" | "go_maybe";
type SortMode = "deadline" | "verified";
type VerificationMode = "all" | "verified" | "unverified";
type ViewMode = "grid" | "list";
const FUNDING = ["full", "partial", "stipend", "none"] as const;
const PROFILE_KEY = "renisan_guest_profile";

const verdictStyle = {
  GO: {
    cls: "bg-success-soft text-success",
    glassCls: "bg-emerald-600/90 text-white border border-white/25 backdrop-blur-md",
    icon: CheckCircle2,
  },
  MAYBE: {
    cls: "bg-warning-soft text-warning",
    glassCls: "bg-amber-600/90 text-white border border-white/25 backdrop-blur-md",
    icon: CircleHelp,
  },
  NO_GO: {
    cls: "bg-danger-soft text-danger",
    glassCls: "bg-rose-600/90 text-white border border-white/25 backdrop-blur-md",
    icon: XCircle,
  },
} as const;

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition ${
        active
          ? "border-accent bg-accent text-white shadow-card"
          : "border-border bg-surface text-text hover:border-accent hover:text-accent"
      }`}
    >
      {children}
    </button>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="mb-2.5 text-sm font-semibold text-text">{title}</legend>
      {children}
    </fieldset>
  );
}

export function OpportunitiesFeedClient({
  locale,
  initialQuery = "",
}: {
  locale: Locale;
  initialQuery?: string;
}) {
  const t = useTranslations("Opportunities");
  const tc = useTranslations("Common");
  const [searchParams] = useState(() => new URLSearchParams(initialQuery));

  const [items, setItems] = useState<OpportunityItemDto[]>([]);
  const [userLists, setUserLists] = useState<SimpleListDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [typeFilter, setTypeFilter] = useState(searchParams.get("type") ?? "");
  const [funding, setFunding] = useState(searchParams.get("funding") ?? "");
  const [closingDays, setClosingDays] = useState(searchParams.get("closing") ?? "");
  const [iraqiOnly, setIraqiOnly] = useState(searchParams.get("iraqi") === "yes");
  const [verification, setVerification] = useState<VerificationMode>(() => {
    const v = searchParams.get("verified");
    return v === "verified" || v === "unverified" ? v : "all";
  });
  const [sort, setSort] = useState<SortMode>(
    searchParams.get("sort") === "verified" ? "verified" : "deadline",
  );
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [eligibleOnly, setEligibleOnly] = useState<EligibleMode>("all");
  const [guestLevel, setGuestLevel] = useState("");
  const [guestGpa, setGuestGpa] = useState("");
  const [guestBirthYear, setGuestBirthYear] = useState("");
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Guests keep their matching inputs on this device only (never sent anywhere but the match query).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as { level?: string; gpa?: string; birthYear?: string };
      /* eslint-disable react-hooks/set-state-in-effect -- one-time restore from localStorage */
      if (saved.level) setGuestLevel(saved.level);
      if (saved.gpa) setGuestGpa(saved.gpa);
      if (saved.birthYear) setGuestBirthYear(saved.birthYear);
      /* eslint-enable react-hooks/set-state-in-effect */
    } catch {
      // ignore unreadable storage
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        PROFILE_KEY,
        JSON.stringify({ level: guestLevel, gpa: guestGpa, birthYear: guestBirthYear }),
      );
    } catch {
      // ignore
    }
  }, [guestLevel, guestGpa, guestBirthYear]);

  useEffect(() => {
    let active = true;
    fetch("/api/lists")
      .then((r) => (r.ok ? (r.json() as Promise<{ lists: SimpleListDto[] }>) : null))
      .then((data) => {
        if (active && data) setUserLists(data.lists);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Keep filters in the address bar so a filtered view can be shared or bookmarked.
  useEffect(() => {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (typeFilter) params.set("type", typeFilter);
    if (funding) params.set("funding", funding);
    if (closingDays) params.set("closing", closingDays);
    if (iraqiOnly) params.set("iraqi", "yes");
    if (verification !== "all") params.set("verified", verification);
    if (sort !== "deadline") params.set("sort", sort);
    const qs = params.toString();
    const path = window.location.pathname;
    window.history.replaceState(window.history.state, "", qs ? `${path}?${qs}` : path);
  }, [q, typeFilter, funding, closingDays, iraqiOnly, verification, sort]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (typeFilter) params.set("type", typeFilter);
    if (funding) params.set("fundingType", funding);
    if (closingDays) params.set("closingDays", closingDays);
    if (iraqiOnly) params.set("iraqiEligibility", "yes");
    if (verification !== "all") params.set("verification", verification);
    if (eligibleOnly !== "all") params.set("eligibleOnly", eligibleOnly);
    if (guestLevel) params.set("educationLevel", guestLevel);
    if (guestGpa) params.set("gpaPercent", guestGpa);
    if (guestBirthYear.length === 4) params.set("birthYear", guestBirthYear);

    const timer = setTimeout(() => {
      fetch(`/api/opportunities?${params.toString()}`)
        .then((res) => (res.ok ? (res.json() as Promise<{ items: OpportunityItemDto[] }>) : null))
        .then((data) => {
          if (!active) return;
          if (data) setItems(data.items);
          setLoading(false);
        })
        .catch(() => {
          if (active) setLoading(false);
        });
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [
    q,
    typeFilter,
    funding,
    closingDays,
    iraqiOnly,
    verification,
    eligibleOnly,
    guestLevel,
    guestGpa,
    guestBirthYear,
  ]);

  const sorted = useMemo(() => {
    if (sort === "deadline") {
      const key = (o: OpportunityItemDto["opportunity"]) =>
        !o.rolling && o.deadline ? new Date(o.deadline).getTime() : Number.POSITIVE_INFINITY;
      return [...items].sort((a, b) => key(a.opportunity) - key(b.opportunity));
    }
    return [...items].sort(
      (a, b) =>
        new Date(b.opportunity.verifiedAt ?? 0).getTime() - new Date(a.opportunity.verifiedAt ?? 0).getTime(),
    );
  }, [items, sort]);

  const activeFilters =
    Number(!!q.trim()) +
    Number(!!typeFilter) +
    Number(!!funding) +
    Number(!!closingDays) +
    Number(iraqiOnly) +
    Number(verification !== "all") +
    Number(eligibleOnly !== "all");

  const clearFilters = () => {
    setQ("");
    setTypeFilter("");
    setFunding("");
    setClosingDays("");
    setIraqiOnly(false);
    setVerification("all");
    setEligibleOnly("all");
  };

  const handleSave = async (opportunityId: string) => {
    setNotice(null);
    const res = await fetch("/api/tracker", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ opportunityId, state: "saved" }),
    });
    if (res.status === 401) {
      setNotice(t("signInToSave"));
      return;
    }
    if (res.ok) {
      setSavedIds((prev) => new Set([...prev, opportunityId]));
    }
  };

  const handleAddToList = async (listId: string, opportunityId: string) => {
    if (!listId) return;
    setNotice(null);
    const res = await fetch(`/api/lists/${listId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ opportunityId }),
    });
    if (res.ok) {
      setSavedIds((prev) => new Set([...prev, opportunityId]));
      setNotice(t("addedToList"));
    }
  };

  const toggleExpanded = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const filters = (
    <div className="flex flex-col gap-7">
      <div className="card-3d flex flex-col gap-3 p-4">
        <div className="flex items-center gap-2.5">
          <span className="icon-3d size-8">
            <UserRound className="size-4" aria-hidden="true" />
          </span>
          <h2 className="text-sm font-extrabold">{t("profileTitle")}</h2>
        </div>
        <p className="text-xs leading-relaxed text-muted">{t("guestHint")}</p>
        <select
          value={guestLevel}
          onChange={(e) => setGuestLevel(e.target.value)}
          aria-label={t("levelLabel")}
          className="field text-sm"
        >
          <option value="">{t("levelLabel")}</option>
          <option value="grade12">{tc("level_grade12")}</option>
          <option value="undergrad">{tc("level_undergrad")}</option>
          <option value="graduate">{tc("level_graduate")}</option>
        </select>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            inputMode="decimal"
            min={0}
            max={110}
            step="0.1"
            value={guestGpa}
            onChange={(e) => setGuestGpa(e.target.value)}
            placeholder={t("gpaPlaceholder")}
            aria-label={t("gpaPlaceholder")}
            className="field text-sm"
          />
          <input
            type="number"
            inputMode="numeric"
            min={1950}
            max={2020}
            value={guestBirthYear}
            onChange={(e) => setGuestBirthYear(e.target.value)}
            placeholder={t("birthYearPlaceholder")}
            aria-label={t("birthYearPlaceholder")}
            className="field text-sm"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          {(["all", "go_maybe", "go"] as const).map((mode) => (
            <label
              key={mode}
              className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-xl px-2.5 text-sm transition ${
                eligibleOnly === mode ? "bg-accent-soft font-semibold text-accent" : "hover:bg-surface-2"
              }`}
            >
              <input
                type="radio"
                name="eligible"
                className="accent-[var(--color-accent)]"
                checked={eligibleOnly === mode}
                onChange={() => setEligibleOnly(mode)}
              />
              {mode === "all" ? t("eligibleAll") : mode === "go" ? t("eligibleGo") : t("eligibleGoMaybe")}
            </label>
          ))}
        </div>
        <p className="text-[11px] text-muted">{t("profileLocalNote")}</p>
      </div>

      <FilterGroup title={t("filterType")}>
        <div className="flex flex-wrap gap-2">
          <Chip active={!typeFilter} onClick={() => setTypeFilter("")}>
            {t("filterAll")}
          </Chip>
          {OPPORTUNITY_TYPES.map((type) => {
            const Icon = typeIcon[type]!;
            return (
              <Chip key={type} active={typeFilter === type} onClick={() => setTypeFilter(type)}>
                <Icon className="size-4" aria-hidden="true" />
                {tc(`type_${type}`)}
              </Chip>
            );
          })}
        </div>
      </FilterGroup>

      <FilterGroup title={t("fundingLabel")}>
        <div className="flex flex-wrap gap-2">
          <Chip active={!funding} onClick={() => setFunding("")}>
            {t("filterAll")}
          </Chip>
          {FUNDING.map((f) => (
            <Chip key={f} active={funding === f} onClick={() => setFunding(f)}>
              {tc(`funding_${f}`)}
            </Chip>
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title={t("verificationLabel")}>
        <div className="flex flex-wrap gap-2">
          {(["all", "verified", "unverified"] as const).map((v) => (
            <Chip key={v} active={verification === v} onClick={() => setVerification(v)}>
              {v === "all" ? t("filterAll") : v === "verified" ? t("verifiedOnly") : t("unverifiedOnly")}
            </Chip>
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title={t("closingLabel")}>
        <div className="flex flex-wrap gap-2">
          {(["", "7", "30", "90"] as const).map((d) => (
            <Chip key={d || "any"} active={closingDays === d} onClick={() => setClosingDays(d)}>
              {d ? t("closingWithin", { days: Number(d) }) : t("closingAny")}
            </Chip>
          ))}
        </div>
      </FilterGroup>

      <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm font-medium">
        <input
          type="checkbox"
          className="mt-1 accent-[var(--color-accent)]"
          checked={iraqiOnly}
          onChange={(e) => setIraqiOnly(e.target.checked)}
        />
        <span>{t("iraqiOnly")}</span>
      </label>
    </div>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[18.5rem_1fr]">
      {/* Filters: sidebar on desktop, drawer on phones */}
      <aside className="hidden lg:block">
        <div className="sticky top-22">{filters}</div>
      </aside>

      <div className="flex min-w-0 flex-col gap-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute start-3.5 top-1/2 size-5 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("searchPlaceholder")}
              aria-label={t("searchPlaceholder")}
              className="field min-h-12 ps-11"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setFiltersOpen((o) => !o)}
              aria-expanded={filtersOpen}
              className="btn btn-secondary min-h-12 flex-1 lg:hidden"
            >
              <SlidersHorizontal className="size-4" aria-hidden="true" />
              {tc("filters")}
              {activeFilters > 0 && (
                <span className="flex size-5 items-center justify-center rounded-full bg-accent text-[11px] text-white">
                  {activeFilters}
                </span>
              )}
            </button>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortMode)}
              aria-label={t("sortLabel")}
              className="field min-h-12 w-auto flex-1 text-sm sm:flex-none"
            >
              <option value="deadline">{t("sortDeadline")}</option>
              <option value="verified">{t("sortVerified")}</option>
            </select>
            <div className="hidden items-center rounded-xl border border-border bg-surface p-1 shadow-card sm:flex">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-pressed={viewMode === "grid"}
                aria-label={t("viewGrid")}
                title={t("viewGrid")}
                className={`inline-flex size-9 items-center justify-center rounded-lg transition ${
                  viewMode === "grid" ? "bg-accent-soft text-accent" : "text-muted hover:text-text"
                }`}
              >
                <LayoutGrid className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                aria-pressed={viewMode === "list"}
                aria-label={t("viewList")}
                title={t("viewList")}
                className={`inline-flex size-9 items-center justify-center rounded-lg transition ${
                  viewMode === "list" ? "bg-accent-soft text-accent" : "text-muted hover:text-text"
                }`}
              >
                <ListIcon className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {filtersOpen && <div className="animate-fade-up lg:hidden">{filters}</div>}

        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <p className="font-medium text-muted" aria-live="polite">
            {loading ? tc("loading") : tc("results", { count: sorted.length })}
          </p>
          {activeFilters > 0 && (
            <button type="button" onClick={clearFilters} className="btn btn-ghost min-h-9 px-2 text-accent">
              <FilterX className="size-4" aria-hidden="true" />
              {tc("clearFilters")}
            </button>
          )}
        </div>

        {notice && (
          <p
            role="status"
            className="rounded-2xl border border-accent/30 bg-accent-soft p-3.5 text-start text-sm font-medium text-accent"
          >
            {notice}
          </p>
        )}

        {loading ? (
          <div className="grid gap-5 md:grid-cols-2" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="card-3d overflow-hidden">
                <div className="skeleton aspect-[2/1] w-full rounded-none" />
                <div className="flex flex-col gap-3 p-5">
                  <div className="skeleton h-5 w-3/4" />
                  <div className="skeleton h-4 w-1/2" />
                  <div className="skeleton h-4 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : sorted.length === 0 ? (
          <div className="card-3d flex flex-col items-center gap-3 p-12 text-center">
            <span className="icon-3d size-14">
              <Search className="size-7" aria-hidden="true" />
            </span>
            <p className="max-w-sm text-sm text-muted">{t("empty")}</p>
            {activeFilters > 0 && (
              <button type="button" onClick={clearFilters} className="btn btn-primary">
                {tc("clearFilters")}
              </button>
            )}
          </div>
        ) : (
          <ul className={viewMode === "grid" ? "grid gap-5 md:grid-cols-2" : "flex flex-col gap-4"}>
            {sorted.map(({ opportunity, match }) => {
              const title = pickText(opportunity.title, locale);
              const summary = pickText(opportunity.summary, locale);
              const isSaved = savedIds.has(opportunity.id);
              const Icon = typeIcon[opportunity.type] ?? Sparkles;
              const verdict = match ? verdictStyle[match.verdict] : null;
              const isOpen = expanded.has(opportunity.id);
              const mediaItems = opportunity.media ?? [];
              const photoCount = mediaItems.filter((m) => m.kind !== "video").length;
              const videoCount = mediaItems.filter((m) => m.kind === "video").length;
              const countries = (opportunity.countries ?? []).slice(0, 2);

              return (
                <li key={opportunity.id}>
                  <article
                    className={`card-3d group flex h-full overflow-hidden ${
                      viewMode === "list" ? "flex-col sm:flex-row" : "flex-col"
                    }`}
                  >
                    <Link
                      href={`/opportunities/${opportunity.id}`}
                      className={viewMode === "list" ? "sm:shrink-0" : "block"}
                    >
                      <OpportunityCover
                        imageUrl={opportunity.imageUrl}
                        type={opportunity.type}
                        alt={title}
                        aspect={viewMode === "list" ? "compact" : "banner"}
                        mediaCount={photoCount}
                        videoCount={videoCount}
                        className={viewMode === "list" ? "sm:h-full" : ""}
                      >
                        {/* Top floating glass badges */}
                        <div className="absolute inset-x-3 top-3 flex flex-wrap items-start justify-between gap-2">
                          <span className="glass-pill chip text-[11px]">
                            <Icon className="size-3.5" aria-hidden="true" />
                            {tc(`type_${opportunity.type}`)}
                          </span>
                          <DeadlineChip
                            deadline={opportunity.deadline}
                            rolling={opportunity.rolling}
                            estimated={opportunity.deadlineStatus === "estimated"}
                            glass
                          />
                        </div>

                        {/* Bottom-start: the profile match verdict (verification lives in the chip row) */}
                        {match && verdict && (
                          <div className="absolute bottom-3 start-3 flex items-center gap-1.5">
                            <span className={`chip ${verdict.glassCls}`}>
                              <verdict.icon className="size-3.5" aria-hidden="true" />
                              {match.verdict === "GO"
                                ? t("verdictGo")
                                : match.verdict === "MAYBE"
                                  ? t("verdictMaybe")
                                  : t("verdictNoGo")}
                            </span>
                          </div>
                        )}
                      </OpportunityCover>
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col gap-3.5 p-5">
                      <div className="min-w-0">
                        <h2 className="line-clamp-2 text-start font-body text-lg font-bold leading-snug tracking-tight">
                          <Link
                            href={`/opportunities/${opportunity.id}`}
                            className="transition-colors hover:text-accent"
                          >
                            <bdi>{title}</bdi>
                          </Link>
                        </h2>
                        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-start text-xs font-semibold text-muted">
                          <bdi>{opportunity.providerName}</bdi>
                          {countries.length > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <Globe2 className="size-3.5" aria-hidden="true" />
                              {countries.map((c) => regionName(c, locale)).join(", ")}
                            </span>
                          )}
                        </p>
                      </div>

                      {summary && (
                        <p className="line-clamp-2 text-start text-sm leading-relaxed text-muted">
                          {summary}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-1.5">
                        {opportunity.status === "published" ? (
                          <span className="chip bg-success-soft text-success">
                            <ShieldCheck className="size-3.5" aria-hidden="true" />
                            {t("verifiedBadge")}
                          </span>
                        ) : (
                          <span className="chip bg-warning-soft text-warning" title={t("unverifiedHint")}>
                            <ShieldAlert className="size-3.5" aria-hidden="true" />
                            {t("unverifiedBadge")}
                          </span>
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
                          {opportunity.iraqiEligibility === "yes" ? (
                            <CheckCircle2 className="size-3.5" aria-hidden="true" />
                          ) : opportunity.iraqiEligibility === "no" ? (
                            <XCircle className="size-3.5" aria-hidden="true" />
                          ) : (
                            <HelpCircle className="size-3.5" aria-hidden="true" />
                          )}
                          {opportunity.iraqiEligibility === "yes"
                            ? t("iraqiYes")
                            : opportunity.iraqiEligibility === "no"
                              ? t("iraqiNo")
                              : t("iraqiUnclearShort")}
                        </span>
                      </div>

                      {match && match.reasons.length > 0 && (
                        <div className="rounded-2xl border border-border/70 bg-surface-2/75 p-3">
                          <button
                            type="button"
                            onClick={() => toggleExpanded(opportunity.id)}
                            aria-expanded={isOpen}
                            className="flex w-full items-center justify-between gap-2 text-start text-xs font-bold"
                          >
                            {t("whyVerdict")}
                            <ChevronDown
                              className={`size-4 text-muted transition ${isOpen ? "rotate-180" : ""}`}
                              aria-hidden="true"
                            />
                          </button>
                          {isOpen && (
                            <ul className="mt-2 flex flex-col gap-1.5">
                              {match.reasons.map((r, idx) => (
                                <li key={`${r.code}-${idx}`} className="flex items-start gap-2 text-xs">
                                  {r.outcome === "pass" ? (
                                    <CheckCircle2
                                      className="mt-0.5 size-3.5 shrink-0 text-success"
                                      aria-hidden="true"
                                    />
                                  ) : r.outcome === "fail" ? (
                                    <XCircle
                                      className="mt-0.5 size-3.5 shrink-0 text-danger"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <CircleHelp
                                      className="mt-0.5 size-3.5 shrink-0 text-warning"
                                      aria-hidden="true"
                                    />
                                  )}
                                  {reasonText(r, locale, tc)}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}

                      <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-border/80 pt-3.5">
                        <a
                          href={opportunity.applyUrl || opportunity.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-primary min-h-10 px-3.5 text-xs"
                        >
                          {opportunity.status === "in_review" ? t("viewSourceButton") : t("applyButton")}
                          <ExternalLink className="size-3.5" aria-hidden="true" />
                        </a>
                        <Link
                          href={`/opportunities/${opportunity.id}`}
                          className="btn btn-secondary min-h-10 px-3.5 text-xs"
                        >
                          {t("viewDetails")}
                        </Link>
                        <button
                          type="button"
                          onClick={() => void handleSave(opportunity.id)}
                          className={`btn min-h-10 px-3 text-xs ${
                            isSaved ? "btn-secondary text-accent" : "btn-ghost"
                          }`}
                          aria-pressed={isSaved}
                        >
                          {isSaved ? (
                            <BookmarkCheck className="size-4" aria-hidden="true" />
                          ) : (
                            <Bookmark className="size-4" aria-hidden="true" />
                          )}
                          {isSaved ? t("savedLabel") : t("saveButton")}
                        </button>
                        {userLists.length > 0 && (
                          <select
                            aria-label={t("addToList")}
                            defaultValue=""
                            onChange={(e) => {
                              const listId = e.target.value;
                              e.target.value = "";
                              void handleAddToList(listId, opportunity.id);
                            }}
                            className="field min-h-10 w-auto text-xs"
                          >
                            <option value="">{t("addToList")}</option>
                            {userLists.map((l) => (
                              <option key={l.id} value={l.id}>
                                {l.name}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
