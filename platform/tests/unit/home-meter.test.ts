import { describe, expect, it } from "vitest";
import { countAtOrBelow, meterColumns, parseAverage, seriesFor, type CutoffSpread } from "@/lib/home/meter";

const spread: CutoffSpread = {
  years: { federal: 2026, krg: 2024 },
  series: {
    "federal:scientific": [5000, 9243, 9500, 10141],
    "federal:literary": [6000, 7000],
    "krg:scientific": [8850],
  },
};

describe("home meter helpers", () => {
  it("selects series like the checker: 'all' spans systems, stream picks its own list", () => {
    expect(seriesFor(spread, "all", "scientific")).toEqual([5000, 8850, 9243, 9500, 10141]);
    expect(seriesFor(spread, "federal", "literary")).toEqual([6000, 7000]);
    expect(seriesFor(spread, "krg", "literary")).toEqual([]);
  });

  it("counts cutoffs at or below the average, including an exact match", () => {
    const s = seriesFor(spread, "federal", "scientific");
    expect(countAtOrBelow(s, 92.43)).toBe(2);
    expect(countAtOrBelow(s, 92.42)).toBe(1);
    expect(countAtOrBelow(s, 49)).toBe(0);
    expect(countAtOrBelow(s, 110)).toBe(4);
  });

  it("builds one column per point and stretches past 100 when cutoffs do", () => {
    const cols = meterColumns(seriesFor(spread, "federal", "scientific"));
    expect(cols[0]).toEqual({ value: 50, count: 1 });
    expect(cols.at(-1)).toEqual({ value: 101, count: 1 });
    expect(cols.reduce((n, c) => n + c.count, 0)).toBe(4);
    expect(meterColumns([])).toHaveLength(51);
  });

  it("parses averages typed with Western or Arabic-Indic digits and either decimal mark", () => {
    expect(parseAverage("92.5")).toBe(92.5);
    expect(parseAverage("92,5")).toBe(92.5);
    expect(parseAverage("٩٢٫٥")).toBe(92.5);
    expect(parseAverage("۹۰")).toBe(90);
    expect(parseAverage("")).toBeNull();
    expect(parseAverage("12")).toBeNull();
    expect(parseAverage("92.555")).toBeNull();
    expect(parseAverage("abc")).toBeNull();
  });
});
