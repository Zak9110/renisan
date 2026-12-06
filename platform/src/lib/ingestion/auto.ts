// Keeps the harvest fresh without anyone pressing a button.
// Production also runs it from the daily cron (/api/cron/daily). This is the safety net for when the
// cron is not set up or has failed (and for local dev): a public feed request that finds the last
// harvest older than 24 hours starts one in the background, after the response has been sent.

import { desc, eq } from "drizzle-orm";
import { after } from "next/server";
import type { Db } from "@/db/client";
import { ingestionRuns } from "@/db/schema";
import { runDailyIngestion } from "./daily";

export const HARVEST_MAX_AGE_MS = 24 * 60 * 60 * 1000;

let running: Promise<unknown> | null = null;

/** True when no harvest has started within maxAgeMs. */
export async function harvestIsStale(db: Db, now: Date = new Date(), maxAgeMs = HARVEST_MAX_AGE_MS) {
  const [last] = await db
    .select({ startedAt: ingestionRuns.startedAt })
    .from(ingestionRuns)
    .where(eq(ingestionRuns.kind, "daily_harvest"))
    .orderBy(desc(ingestionRuns.startedAt))
    .limit(1);
  return !last || now.getTime() - last.startedAt.getTime() > maxAgeMs;
}

/**
 * Starts a harvest if one is due and none is already running in this process.
 * Returns the promise (for tests); route handlers should use scheduleHarvestIfStale instead.
 */
export async function refreshHarvestIfStale(db: Db, now: Date = new Date()): Promise<boolean> {
  if (running) return false;
  if (!(await harvestIsStale(db, now))) return false;
  if (running) return false; // another request won the race while we were checking
  running = runDailyIngestion(db)
    .catch((err: unknown) => {
      console.error("[harvest] background refresh failed:", (err as Error).message);
    })
    .finally(() => {
      running = null;
    });
  await running;
  return true;
}

/** Non-blocking: the feed response is never delayed by a harvest. */
export function scheduleHarvestIfStale(db: Db) {
  after(async () => {
    try {
      await refreshHarvestIfStale(db);
    } catch (err) {
      console.error("[harvest] staleness check failed:", (err as Error).message);
    }
  });
}
