// Pure helpers for the home page's glazed-brick average meter.
// Uses the real Federal (MOHESR) and KRG (Zankoline) cutoff datasets.

import type { DatasetMeta, FederalCutoff, KRGCutoff } from './types';

export type MeterSystem = 'all' | 'federal' | 'krg';
export type MeterStream = 'scientific' | 'literary' | 'vocational';

/** Latest-year cutoffs: minimum averages x100, sorted ascending, keyed "system:stream". */
export interface CutoffSpread {
  years: Partial<Record<'federal' | 'krg', string>>;
  series: Record<string, number[]>;
}

/** Builds a CutoffSpread from the loaded Federal and KRG datasets. */
export function buildCutoffSpread(
  federalData: FederalCutoff[],
  krgData: KRGCutoff[],
  meta: DatasetMeta | null,
  lang: string = 'en'
): CutoffSpread {
  const series: Record<string, number[]> = {};
  for (const r of federalData) {
    const key = `federal:${r.stream}`;
    (series[key] ??= []).push(Math.round(r.min_average * 100));
  }
  for (const r of krgData) {
    const key = `krg:${r.stream}`;
    (series[key] ??= []).push(Math.round(r.min_composite_score * 100));
  }
  for (const arr of Object.values(series)) arr.sort((a, b) => a - b);

  const years: CutoffSpread['years'] = {};
  if (meta?.federal) {
    years.federal = (lang === 'ar' && meta.federal.year_label_ar) || meta.federal.year_label;
  }
  if (meta?.krg) {
    years.krg = (lang === 'ar' && meta.krg.year_label_ar) || meta.krg.year_label;
  }
  return { years, series };
}

/** All cutoffs for a system/stream choice ("all" spans both Federal and KRG). */
export function seriesFor(spread: CutoffSpread, system: MeterSystem, stream: string): number[] {
  const out: number[] = [];
  for (const [key, values] of Object.entries(spread.series)) {
    const [sys, str] = key.split(':');
    if (system !== 'all' && sys !== system) continue;
    if (stream !== 'all' && str !== stream) continue;
    out.push(...values);
  }
  return out.sort((a, b) => a - b);
}

/** How many cutoffs are at or below the average (binary search on the sorted x100 list). */
export function countAtOrBelow(sorted: number[], average: number): number {
  const target = Math.round(average * 100);
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] <= target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** One column per whole average point from `from` to the highest cutoff (at least `to`). */
export function meterColumns(sorted: number[], from = 50, to = 100): { value: number; count: number }[] {
  const max = sorted.length ? Math.max(to, Math.floor(sorted[sorted.length - 1] / 100)) : to;
  const cols = Array.from({ length: max - from + 1 }, (_, i) => ({ value: from + i, count: 0 }));
  for (const v of sorted) {
    const idx = Math.min(Math.max(Math.floor(v / 100) - from, 0), cols.length - 1);
    cols[idx].count++;
  }
  return cols;
}

/** Parses what a student typed ("92.5", "92,5", Arabic-Indic or Kurdish digits) into an average, or null. */
export function parseAverage(input: string): number | null {
  const western = input
    .trim()
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٫,،]/g, '.');
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(western)) return null;
  const n = Number(western);
  return n >= 40 && n <= 110 ? n : null;
}
