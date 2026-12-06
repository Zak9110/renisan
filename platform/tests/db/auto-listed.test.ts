import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createDb, type Db } from "@/db/client";
import { runMigrations } from "@/db/migrate";
import { ingestionRuns, opportunities, users } from "@/db/schema";

// `after` only works inside a Next request; the background refresh is tested directly instead.
vi.mock("next/server", () => ({ after: (fn: () => unknown) => void fn() }));

const { getOpportunityDetail, listPublicOpportunities, AUTO_LIST_MIN_SCORE } =
  await import("@/lib/opportunities/service");
const { harvestIsStale, refreshHarvestIfStale } = await import("@/lib/ingestion/auto");

const URL_ = "pglite://memory";
let db: Db;
let close: () => Promise<void>;
const now = new Date("2026-12-04T09:00:00Z");
const ids: Record<string, string> = {};

beforeAll(async () => {
  ({ db, close } = createDb(URL_));
  await runMigrations(db, URL_);
  const [editor] = await db
    .insert(users)
    .values({ email: "auto-editor@example.org", role: "editor" })
    .returning();

  const base = {
    type: "scholarship" as const,
    providerName: "SAMPLE — Provider",
    rolling: false,
    iraqiEligibility: "yes" as const,
  };
  const rows = [
    {
      key: "verified",
      ...base,
      title: { en: "SAMPLE — Verified" },
      sourceUrl: "https://example.org/verified",
      status: "published" as const,
      deadline: new Date("2027-02-01T20:59:59Z"),
      deadlineStatus: "confirmed" as const,
      verifiedBy: editor!.id,
      verifiedAt: now,
    },
    {
      key: "auto",
      ...base,
      title: { en: "SAMPLE — Auto collected" },
      sourceUrl: "https://example.org/auto",
      status: "in_review" as const,
      deadline: new Date("2027-01-15T20:59:59Z"),
      deadlineStatus: "estimated" as const,
      ingestScore: AUTO_LIST_MIN_SCORE + 10,
    },
    {
      key: "lowScore",
      ...base,
      title: { en: "SAMPLE — Low score" },
      sourceUrl: "https://example.org/low",
      status: "in_review" as const,
      ingestScore: AUTO_LIST_MIN_SCORE - 1,
    },
    {
      key: "pastEstimate",
      ...base,
      title: { en: "SAMPLE — Past estimate" },
      sourceUrl: "https://example.org/past",
      status: "in_review" as const,
      deadline: new Date("2026-11-01T20:59:59Z"),
      deadlineStatus: "estimated" as const,
      ingestScore: 90,
    },
    {
      key: "manual",
      ...base,
      title: { en: "SAMPLE — Manual submission" },
      sourceUrl: "https://example.org/manual",
      status: "in_review" as const,
    },
  ];
  for (const { key, ...values } of rows) {
    const [r] = await db.insert(opportunities).values(values).returning({ id: opportunities.id });
    ids[key] = r!.id;
  }
});
afterAll(async () => close());

const listedIds = async (
  opts?: Parameters<typeof listPublicOpportunities>[4],
  verification?: "verified" | "unverified",
) =>
  (await listPublicOpportunities(db, { verification }, null, now, opts)).map((r) => r.opportunity.id).sort();

describe("auto-listed (unverified) opportunities", () => {
  it("are shown on the website feed next to verified ones", async () => {
    expect(await listedIds({ includeUnverified: true })).toEqual([ids.verified, ids.auto].sort());
  });

  it("are never included unless asked (Telegram alerts and reminders)", async () => {
    expect(await listedIds()).toEqual([ids.verified]);
  });

  it("can be filtered to verified only or unverified only", async () => {
    expect(await listedIds({ includeUnverified: true }, "verified")).toEqual([ids.verified]);
    expect(await listedIds({ includeUnverified: true }, "unverified")).toEqual([ids.auto]);
  });

  it("have a public detail page; low-score, past and manual queue items do not", async () => {
    expect((await getOpportunityDetail(db, ids.auto!, null, now))?.opportunity.status).toBe("in_review");
    for (const key of ["lowScore", "pastEstimate", "manual"]) {
      expect(await getOpportunityDetail(db, ids[key]!, null, now), key).toBeNull();
    }
  });
});

describe("background harvest refresh", () => {
  it("runs when no harvest happened in the last 24 hours, and not again right after", async () => {
    expect(await harvestIsStale(db, now)).toBe(true);
    await db
      .insert(ingestionRuns)
      .values({ kind: "daily_harvest", startedAt: new Date(now.getTime() - 3_600_000) });
    expect(await harvestIsStale(db, now)).toBe(false);
    expect(await refreshHarvestIfStale(db, now)).toBe(false);
    expect(await harvestIsStale(db, new Date(now.getTime() + 25 * 3_600_000))).toBe(true);
  });
});
