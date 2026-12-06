import { describe, expect, it } from "vitest";
import { baghdadDate, daysUntil, formatDate, formatMonthYear } from "@/lib/dates";

describe("daysUntil (Asia/Baghdad calendar days)", () => {
  const deadline = "2026-03-01T20:59:59Z"; // 23:59 on 1 March in Baghdad

  it("is 0 on the last day, not 1", () => {
    expect(daysUntil(deadline, new Date("2026-03-01T07:00:00Z"))).toBe(0); // 10:00 Baghdad
  });

  it("is 1 the day before", () => {
    expect(daysUntil(deadline, new Date("2026-02-28T07:00:00Z"))).toBe(1);
  });

  it("goes negative once the day has passed", () => {
    expect(daysUntil(deadline, new Date("2026-03-03T07:00:00Z"))).toBe(-2);
  });

  it("returns null without a date", () => {
    expect(daysUntil(null)).toBeNull();
  });
});

describe("baghdadDate", () => {
  it("uses the Baghdad day, not the UTC day", () => {
    expect(baghdadDate("2026-02-28T21:00:00Z")).toBe("2026-03-01");
  });
});

describe("formatDate / formatMonthYear (hydration-safe for ckb and kmr)", () => {
  // 23:30 UTC on 14 Dec is already 15 Dec in Baghdad.
  const d = "2026-12-14T23:30:00Z";

  it("uses CLDR Kurdish month names with Western digits, in Baghdad time", () => {
    expect(formatDate(d, "ckb")).toBe("15 کانونی یەکەم 2026");
    expect(formatDate(d, "ckb", "long")).toBe("15ی کانونی یەکەمی 2026");
    expect(formatDate(d, "kmr")).toBe("15 berfanbar 2026");
    expect(formatDate(d, "kmr", "long")).toBe("15ê berfanbara 2026an");
    expect(formatMonthYear(d, "ckb")).toBe("کانونی یەکەم 2026");
    expect(formatMonthYear(d, "kmr")).toBe("berfanbara 2026an");
  });

  it("never depends on the runtime's Kurdish locale data", () => {
    // Chrome has no ckb/kmr data, so the output must not contain Eastern Arabic digits.
    for (const l of ["ckb", "kmr"]) expect(formatDate(d, l, "long")).not.toMatch(/[٠-٩]/);
  });

  it("still uses Intl for en and ar", () => {
    expect(formatDate(d, "en", "long")).toBe("December 15, 2026");
    expect(formatMonthYear(d, "en")).toBe("December 2026");
  });
});
