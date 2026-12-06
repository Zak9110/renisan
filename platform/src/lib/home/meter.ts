// Pure helpers for the home page's average meter. Safe for client and server.
// They mirror queryAdmissions' default rules so the count matches the checker's total:
// latest year per system, stream includes its sub-streams, cutoff <= average.

export type MeterSystem = "all" | "federal" | "krg";

/** Latest-year cutoffs: minimum averages x100, sorted ascending, keyed "system:stream". */
export interface CutoffSpread {
  years: Partial<Record<"federal" | "krg" | "private", number>>;
  series: Record<string, number[]>;
}

/** All cutoffs for a system/stream choice ("all" system spans every system, as the checker does). */
export function seriesFor(spread: CutoffSpread, system: MeterSystem, stream: string): number[] {
  const out: number[] = [];
  for (const [key, values] of Object.entries(spread.series)) {
    const [sys, str] = key.split(":");
    if (system !== "all" && sys !== system) continue;
    if (stream !== "all" && str !== stream) continue;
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
    if (sorted[mid]! <= target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** One column per whole average point from `from` to the highest cutoff (at least `to`). */
export function meterColumns(sorted: number[], from = 50, to = 100): { value: number; count: number }[] {
  const max = sorted.length ? Math.max(to, Math.floor(sorted[sorted.length - 1]! / 100)) : to;
  const cols = Array.from({ length: max - from + 1 }, (_, i) => ({ value: from + i, count: 0 }));
  for (const v of sorted) {
    const idx = Math.min(Math.max(Math.floor(v / 100) - from, 0), cols.length - 1);
    cols[idx]!.count++;
  }
  return cols;
}

/** Parses what a student typed ("92.5", "92,5", Arabic-Indic digits) into an average, or null. */
export function parseAverage(input: string): number | null {
  const western = input
    .trim()
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٫,]/g, ".");
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(western)) return null;
  const n = Number(western);
  return n >= 40 && n <= 110 ? n : null;
}
