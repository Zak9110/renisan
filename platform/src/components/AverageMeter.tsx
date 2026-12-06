"use client";

import { useId, useMemo, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import {
  countAtOrBelow,
  meterColumns,
  parseAverage,
  seriesFor,
  type CutoffSpread,
  type MeterSystem,
} from "@/lib/home/meter";

const STREAMS = ["scientific", "literary", "applied", "vocational"] as const;
const SYSTEMS: MeterSystem[] = ["all", "federal", "krg"];
const STREAM_KEY = {
  scientific: "streamScientific",
  literary: "streamLiterary",
  applied: "streamApplied",
  vocational: "streamVocational",
} as const;
const SYSTEM_KEY = { all: "systemAllShort", federal: "systemFederalShort", krg: "systemKrgShort" } as const;

/** Tallest column in bricks; each brick stands for the same number of programmes. */
const WALL_ROWS = 14;
const COL_W = 10;
const BRICK_W = 8.4;
const BRICK_H = 4.6;
const ROW_H = 5.8;

const nf = new Intl.NumberFormat("en-US");

/**
 * The home page's signature: a wall of glazed bricks built from the real cutoff lists.
 * Each column is one point of average; bricks within reach of the typed average turn gold.
 * The form is a plain GET to the checker, so it still works without JavaScript.
 */
export function AverageMeter({
  locale,
  spread,
  intro,
}: {
  locale: string;
  spread: CutoffSpread;
  intro: ReactNode;
}) {
  const t = useTranslations("Home");
  const ta = useTranslations("Admissions");
  const uid = useId();
  const [input, setInput] = useState("");
  const [stream, setStream] = useState<(typeof STREAMS)[number]>("scientific");
  const [system, setSystem] = useState<MeterSystem>("all");

  const hasData = Object.keys(spread.series).length > 0;
  const series = useMemo(() => seriesFor(spread, system, stream), [spread, system, stream]);
  const cols = useMemo(() => meterColumns(series), [series]);
  const average = parseAverage(input);
  const reach = average != null ? countAtOrBelow(series, average) : series.length;

  const maxCount = Math.max(1, ...cols.map((c) => c.count));
  const perBrick = Math.max(1, Math.ceil(maxCount / WALL_ROWS));
  const width = cols.length * COL_W;
  const height = WALL_ROWS * ROW_H + ROW_H / 2 + 2;
  const from = cols[0]?.value ?? 50;
  const to = cols.at(-1)?.value ?? 100;
  const markerPct =
    average != null ? Math.min(100, Math.max(0, ((average - from + 0.5) / cols.length) * 100)) : null;

  const lists = (["federal", "krg"] as const)
    .filter((s) => spread.years[s])
    .map((s) => `${ta(SYSTEM_KEY[s])} ${spread.years[s]}`)
    .join(locale === "ar" || locale === "ckb" ? "، " : ", ");

  return (
    <section className="hero-band relative isolate overflow-hidden">
      <div
        aria-hidden="true"
        className="brick-texture pointer-events-none absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
      />
      <div className="mx-auto grid max-w-6xl gap-10 px-4 pb-6 pt-12 sm:pt-16 lg:grid-cols-[1.15fr_0.85fr] lg:items-end lg:gap-14">
        <div className="flex flex-col gap-6">{intro}</div>

        <form
          action={`/${locale}/admissions`}
          method="get"
          className="flex flex-col gap-5 rounded-2xl border border-white/12 bg-white/[0.06] p-5 backdrop-blur-md sm:p-6"
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${uid}-avg`} className="text-sm font-semibold text-white/80">
              {t("quickAverage")}
            </label>
            <input
              id={`${uid}-avg`}
              name="average"
              type="number"
              inputMode="decimal"
              min={40}
              max={110}
              step="0.01"
              required
              placeholder="92.5"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              aria-describedby={`${uid}-hint`}
              className="no-spin w-full rounded-xl border border-white/15 bg-lapis-night/60 px-4 py-2 text-5xl font-extrabold tabular-nums tracking-tight text-white placeholder:text-white/25 focus:border-gold-glaze focus:ring-4 focus:ring-gold-glaze/25 focus-visible:outline-none sm:text-6xl"
            />
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-semibold text-white/80">{ta("streamLabel")}</legend>
            <div className="flex flex-wrap gap-1.5">
              {STREAMS.map((s) => (
                <label key={s} className="cursor-pointer">
                  <input
                    type="radio"
                    name="stream"
                    value={s}
                    checked={stream === s}
                    onChange={() => setStream(s)}
                    className="peer sr-only"
                  />
                  <span className="inline-flex min-h-10 items-center rounded-full border border-white/15 px-3.5 text-sm font-semibold text-white/75 transition peer-checked:border-gold-glaze peer-checked:bg-gold-glaze peer-checked:text-[#1c1302] peer-focus-visible:ring-2 peer-focus-visible:ring-white hover:border-white/40">
                    {ta(STREAM_KEY[s])}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-semibold text-white/80">{ta("systemLabel")}</legend>
            <div className="grid grid-cols-3 rounded-xl border border-white/15 p-1">
              {SYSTEMS.map((s) => (
                <label key={s} className="cursor-pointer">
                  <input
                    type="radio"
                    name="system"
                    value={s}
                    checked={system === s}
                    onChange={() => setSystem(s)}
                    className="peer sr-only"
                  />
                  <span className="flex min-h-10 items-center justify-center rounded-lg px-2 text-center text-sm font-semibold text-white/70 transition peer-checked:bg-white peer-checked:text-lapis-night peer-focus-visible:ring-2 peer-focus-visible:ring-gold-glaze">
                    {ta(SYSTEM_KEY[s])}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <button type="submit" className="btn btn-gold min-h-12 text-base">
            {t("quickSubmit")}
            <ArrowRight className="flip-rtl size-5" aria-hidden="true" />
          </button>
        </form>
      </div>

      {/* The wall (hidden only if the cutoff lists could not be read at all) */}
      {hasData && (
        <figure className="mx-auto max-w-6xl px-4 pb-10 pt-4 sm:pb-14">
          <figcaption aria-live="polite" className="mb-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-display text-5xl font-extrabold tabular-nums text-gold-glaze sm:text-6xl">
              {nf.format(reach)}
            </span>
            <span className="text-base font-medium text-white/80 sm:text-lg">
              {series.length === 0
                ? t("meterEmpty")
                : average != null
                  ? t("meterReach", { average: String(average) })
                  : t("meterIdle")}
            </span>
          </figcaption>

          <div className="relative">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              preserveAspectRatio="none"
              role="img"
              aria-label={t("meterChart", { from, to })}
              className="flip-rtl block h-28 w-full sm:h-40 lg:h-52"
            >
              {cols.map((c, i) => {
                const bricks = c.count ? Math.max(1, Math.round(c.count / perBrick)) : 0;
                const lit = average != null && c.value <= average;
                const offset = i % 2 ? ROW_H / 2 : 0;
                return (
                  <g key={c.value} className="meter-rise" style={{ ["--col" as string]: i }}>
                    {Array.from({ length: bricks }, (_, r) => (
                      <rect
                        key={r}
                        className="meter-brick"
                        data-lit={lit}
                        style={{ ["--col" as string]: i }}
                        x={i * COL_W + (COL_W - BRICK_W) / 2}
                        y={height - 1 - offset - (r + 1) * ROW_H + (ROW_H - BRICK_H)}
                        width={BRICK_W}
                        height={BRICK_H}
                        rx={0.8}
                      />
                    ))}
                  </g>
                );
              })}
              <line
                x1="0"
                x2={width}
                y1={height - 0.5}
                y2={height - 0.5}
                stroke="white"
                strokeOpacity="0.2"
              />
            </svg>
            {markerPct != null && series.length > 0 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 w-px bg-gold-glaze shadow-[0_0_12px_2px_rgb(237_180_58/0.55)] transition-[inset-inline-start] duration-300"
                style={{ insetInlineStart: `${markerPct}%` }}
              />
            )}
          </div>

          <div
            aria-hidden="true"
            className="relative mt-2 h-4 text-xs font-semibold tabular-nums text-white/55"
          >
            {[from, 60, 70, 80, 90, 100]
              .filter((v, i, all) => v <= to && all.indexOf(v) === i)
              .map((v) => (
                <span
                  key={v}
                  className="absolute top-0 -translate-x-1/2 rtl:translate-x-1/2"
                  style={{ insetInlineStart: `${((v - from + 0.5) / cols.length) * 100}%` }}
                >
                  {v}
                </span>
              ))}
          </div>

          <div className="mt-5 flex flex-col gap-1 text-sm text-white/65 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
            <p id={`${uid}-hint`}>{t("meterHint")}</p>
            {lists && <p className="shrink-0 text-white/50">{t("meterSource", { lists })}</p>}
          </div>
        </figure>
      )}
      {!hasData && <div className="pb-10" />}
    </section>
  );
}
