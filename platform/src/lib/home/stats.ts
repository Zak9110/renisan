import { count, countDistinct } from "drizzle-orm";
import type { Db } from "@/db/client";
import { cutoffs, departments, universities } from "@/db/schema";
import { listPublicOpportunities } from "@/lib/opportunities/service";
import type { CutoffSpread } from "./meter";

export type { CutoffSpread };

export interface HomeClosingItem {
  id: string;
  type: string;
  title: Record<string, string | undefined>;
  providerName: string;
  deadline: string | null;
  deadlineStatus: string;
  rolling: boolean;
  fundingType: string | null;
  status: string;
  imageUrl: string | null;
  mediaCount: number;
  countries: string[];
}

export interface HomeStats {
  openOpportunities: number;
  programmes: number;
  universities: number;
  governorates: number;
  closingSoon: HomeClosingItem[];
  cutoffSpread: CutoffSpread;
}

/** Latest-year cutoffs per system/stream for the home meter (see ./meter.ts for the rules). */
export async function getCutoffSpread(db: Db): Promise<CutoffSpread> {
  const rows = await db
    .select({ system: cutoffs.system, stream: cutoffs.stream, year: cutoffs.year, min: cutoffs.minAverage })
    .from(cutoffs);
  const years: CutoffSpread["years"] = {};
  for (const r of rows) if (!years[r.system] || r.year > years[r.system]!) years[r.system] = r.year;
  const series: Record<string, number[]> = {};
  for (const r of rows) {
    if (r.year !== years[r.system]) continue;
    const key = `${r.system}:${r.stream.split("-")[0]}`;
    (series[key] ??= []).push(Math.round(r.min * 100));
  }
  for (const list of Object.values(series)) list.sort((a, b) => a - b);
  return { years, series };
}

/** Live numbers for the landing page. Every figure is counted from the database, never typed in. */
export async function getHomeStats(db: Db, now: Date = new Date()): Promise<HomeStats> {
  const [open, [deptRow], [uniRow], cutoffSpread] = await Promise.all([
    listPublicOpportunities(db, {}, null, now, { includeUnverified: true }),
    db.select({ n: count() }).from(departments),
    db.select({ n: count(), governorates: countDistinct(universities.governorate) }).from(universities),
    getCutoffSpread(db),
  ]);

  // Confirmed deadlines first (soonest), then rolling listings, then other open leads if fewer than 4.
  const dated = open
    .filter(
      (r) => !r.opportunity.rolling && r.opportunity.deadline && r.opportunity.deadlineStatus === "confirmed",
    )
    .sort((a, b) => a.opportunity.deadline!.getTime() - b.opportunity.deadline!.getTime());
  const rolling = open.filter((r) => r.opportunity.rolling);
  const pickedIds = new Set([...dated, ...rolling].map((r) => r.opportunity.id));
  const rest = open
    .filter((r) => !pickedIds.has(r.opportunity.id))
    .sort((a, b) => (b.opportunity.ingestScore ?? 0) - (a.opportunity.ingestScore ?? 0));
  const closingSoon = [...dated, ...rolling, ...rest].slice(0, 4).map(({ opportunity: o }) => ({
    id: o.id,
    type: o.type,
    title: o.title,
    providerName: o.providerName,
    deadline: o.deadline?.toISOString() ?? null,
    deadlineStatus: o.deadlineStatus,
    rolling: o.rolling,
    fundingType: o.fundingType ?? null,
    status: o.status,
    imageUrl: o.imageUrl ?? null,
    mediaCount: Array.isArray(o.media) ? o.media.length : 0,
    countries: o.countries ?? [],
  }));

  return {
    openOpportunities: open.length,
    programmes: deptRow?.n ?? 0,
    universities: uniRow?.n ?? 0,
    governorates: uniRow?.governorates ?? 0,
    closingSoon,
    cutoffSpread,
  };
}
