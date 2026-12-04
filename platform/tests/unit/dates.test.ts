import { describe, expect, it } from "vitest";
import { baghdadDate, daysUntil } from "@/lib/dates";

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
