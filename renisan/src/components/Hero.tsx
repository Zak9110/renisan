import { useId, useMemo, useState, useEffect } from 'preact/hooks';
import { useI18n } from '../hooks/useI18n';
import { Icon } from './Icon';
import { fillTemplate } from '../lib/format';
import type { DatasetMeta, FederalCutoff, KRGCutoff } from '../lib/types';
import {
  buildCutoffSpread,
  countAtOrBelow,
  meterColumns,
  parseAverage,
  seriesFor,
  type MeterStream,
  type MeterSystem
} from '../lib/meter';

interface HeroProps {
  meta: DatasetMeta | null;
  federalData: FederalCutoff[];
  krgData: KRGCutoff[];
  scholarshipCount: number;
  initialScore?: number | null;
  onApplyMeter: (params: { score: string; stream: MeterStream; system: MeterSystem }) => void;
  onOpenScholarships: () => void;
  onOpenGuides: () => void;
}

const STREAMS: MeterStream[] = ['scientific', 'literary', 'vocational'];
const SYSTEMS: MeterSystem[] = ['all', 'federal', 'krg'];

const WALL_ROWS = 14;
const COL_W = 10;
const BRICK_W = 8.4;
const BRICK_H = 4.6;
const ROW_H = 5.8;

const nf = new Intl.NumberFormat('en-US');

/**
 * Signature Glazed Brick Hero & Average Meter:
 * A wall of glazed bricks built from the real Federal (MOHESR) and KRG (Zankoline) cutoff lists.
 * Each column is one point of average; bricks within reach of the typed average turn gold.
 */
export function Hero({
  meta,
  federalData,
  krgData,
  scholarshipCount,
  initialScore,
  onApplyMeter,
  onOpenScholarships,
  onOpenGuides
}: HeroProps) {
  const { t, lang } = useI18n();
  const uid = useId();
  const [input, setInput] = useState<string>(() => (initialScore != null ? String(initialScore) : ''));
  const [stream, setStream] = useState<MeterStream>('scientific');
  const [system, setSystem] = useState<MeterSystem>('all');

  useEffect(() => {
    if (initialScore != null && input === '') {
      setInput(String(initialScore));
    }
  }, [initialScore]);

  const spread = useMemo(
    () => buildCutoffSpread(federalData, krgData, meta, lang),
    [federalData, krgData, meta, lang]
  );

  const uniqueUniversities = useMemo(() => {
    const set = new Set<string>();
    for (const r of federalData) if (r.university_en) set.add(r.university_en);
    for (const r of krgData) if (r.university_en) set.add(r.university_en);
    return set.size;
  }, [federalData, krgData]);

  const cutoffCount = federalData.length + krgData.length;
  const hasData = cutoffCount > 0;
  const series = useMemo(() => seriesFor(spread, system, stream), [spread, system, stream]);
  const cols = useMemo(() => meterColumns(series), [series]);
  const average = parseAverage(input);
  const reach = average != null ? countAtOrBelow(series, average) : series.length;

  const maxCount = Math.max(1, ...cols.map((c) => c.count));
  const perBrick = Math.max(1, Math.ceil(maxCount / WALL_ROWS));
  const width = cols.length * COL_W;
  const height = WALL_ROWS * ROW_H + ROW_H / 2 + 2;
  const from = cols[0]?.value ?? 50;
  const to = cols[cols.length - 1]?.value ?? 100;
  const markerPct =
    average != null ? Math.min(100, Math.max(0, ((average - from + 0.5) / cols.length) * 100)) : null;

  const lists = (['federal', 'krg'] as const)
    .filter((s) => spread.years[s])
    .map((s) => `${s === 'federal' ? t('meterSystemFederal') : t('meterSystemKrg')} ${spread.years[s]}`)
    .join(lang === 'ar' || lang === 'ckb' ? '، ' : ', ');

  const streamLabel = (s: MeterStream) =>
    s === 'scientific' ? t('streamScientific') : s === 'literary' ? t('streamLiterary') : t('streamVocational');

  const systemLabel = (s: MeterSystem) =>
    s === 'all' ? t('meterSystemAll') : s === 'federal' ? t('meterSystemFederal') : t('meterSystemKrg');

  const handleSubmit = (e: Event) => {
    e.preventDefault();
    const cleaned = average != null ? String(average) : input.trim();
    onApplyMeter({ score: cleaned, stream, system });
  };

  return (
    <section class="hero-band" aria-labelledby="hero-title">
      <div aria-hidden="true" class="brick-texture hero-band__texture" />

      <div class="hero-band__grid">
        <div class="hero-intro">
          <p class="hero-badge">
            <Icon name="shield" size={16} />
            <span>{t('heroBadge')}</span>
          </p>
          <h2 id="hero-title" class="hero-band__title">
            {t('heroTitleLead')} {t('heroTitleAccent')}
          </h2>
          <p class="hero-band__subtitle">{t('heroSubtitle')}</p>

          <div class="hero-actions">
            <button type="button" class="hero-btn hero-btn--white" onClick={onOpenScholarships}>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <span>{t('heroCtaBrowse')}</span>
            </button>
            <button type="button" class="hero-btn hero-btn--ghost" onClick={onOpenGuides}>
              <span>{t('heroCtaGuides')}</span>
            </button>
          </div>

          {hasData && (
            <dl class="hero-facts">
              <div class="hero-fact">
                <dt class="hero-fact__label">{t('statCutoffs')}</dt>
                <dd class="hero-fact__value">{nf.format(cutoffCount)}</dd>
              </div>
              <div class="hero-fact">
                <dt class="hero-fact__label">{t('statUniversities')}</dt>
                <dd class="hero-fact__value">{nf.format(uniqueUniversities)}</dd>
              </div>
              <div class="hero-fact">
                <dt class="hero-fact__label">{t('statScholarships')}</dt>
                <dd class="hero-fact__value">{nf.format(scholarshipCount)}</dd>
              </div>
            </dl>
          )}
        </div>

        <form class="meter-form" onSubmit={handleSubmit}>
          <div class="meter-field">
            <label for={`${uid}-avg`} class="meter-label">
              {t('meterQuickAverage')}
            </label>
            <input
              id={`${uid}-avg`}
              type="text"
              inputMode="decimal"
              placeholder="92.5"
              value={input}
              onInput={(e) => setInput((e.target as HTMLInputElement).value)}
              aria-describedby={`${uid}-hint`}
              class="meter-input"
            />
          </div>

          <fieldset class="meter-fieldset">
            <legend>{t('streamLabel')}</legend>
            <div class="meter-pills" role="radiogroup" aria-label={t('streamLabel')}>
              {STREAMS.map((s) => (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={stream === s}
                  class={`meter-pill ${stream === s ? 'meter-pill--active' : ''}`}
                  onClick={() => setStream(s)}
                >
                  {streamLabel(s)}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset class="meter-fieldset">
            <legend>{t('systemSelectorLabel')}</legend>
            <div class="meter-segment" role="radiogroup" aria-label={t('systemSelectorLabel')}>
              {SYSTEMS.map((s) => (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={system === s}
                  class={`meter-segment__btn ${system === s ? 'meter-segment__btn--active' : ''}`}
                  onClick={() => setSystem(s)}
                >
                  {systemLabel(s)}
                </button>
              ))}
            </div>
          </fieldset>

          <button type="submit" class="hero-btn hero-btn--gold">
            <span>{t('meterQuickSubmit')}</span>
            <svg aria-hidden="true" class="flip-rtl" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </button>
        </form>
      </div>

      {hasData && (
        <figure class="meter-wall">
          <figcaption aria-live="polite" class="meter-wall__caption">
            <span class="meter-wall__count">{nf.format(reach)}</span>
            <span class="meter-wall__desc">
              {series.length === 0
                ? t('meterEmpty')
                : average != null
                  ? fillTemplate(t('meterReach'), { average: String(average) })
                  : t('meterIdle')}
            </span>
          </figcaption>

          <div class="meter-wall__stage">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              preserveAspectRatio="none"
              role="img"
              aria-label={fillTemplate(t('meterChart'), { from, to })}
              class="meter-wall__svg flip-rtl"
            >
              {cols.map((c, i) => {
                const bricks = c.count ? Math.max(1, Math.round(c.count / perBrick)) : 0;
                const lit = average != null && c.value <= average;
                const offset = i % 2 ? ROW_H / 2 : 0;
                return (
                  <g key={c.value} class="meter-rise" style={{ ['--col' as string]: i }}>
                    {Array.from({ length: bricks }, (_, r) => (
                      <rect
                        key={r}
                        class="meter-brick"
                        data-lit={lit}
                        style={{ ['--col' as string]: i }}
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
              <line x1="0" x2={width} y1={height - 0.5} y2={height - 0.5} stroke="white" stroke-opacity="0.2" />
            </svg>

            {markerPct != null && series.length > 0 && (
              <div
                aria-hidden="true"
                class="meter-marker"
                style={{ insetInlineStart: `${markerPct}%` }}
              />
            )}
          </div>

          <div aria-hidden="true" class="meter-axis">
            {[from, 60, 70, 80, 90, 100]
              .filter((v, i, all) => v <= to && all.indexOf(v) === i)
              .map((v) => (
                <span
                  key={v}
                  class="meter-axis__tick"
                  style={{ insetInlineStart: `${((v - from + 0.5) / cols.length) * 100}%` }}
                >
                  {v}
                </span>
              ))}
          </div>

          <div class="meter-wall__foot">
            <p id={`${uid}-hint`}>{t('meterHint')}</p>
            {lists && <p class="meter-wall__source">{fillTemplate(t('meterSource'), { lists })}</p>}
          </div>
        </figure>
      )}
    </section>
  );
}
