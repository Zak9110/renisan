import { count, countDistinct } from "drizzle-orm";
import type { Db } from "@/db/client";
import { departments, universities } from "@/db/schema";
import { listPublicOpportunities } from "@/lib/opportunities/service";

export interface HomeClosingItem {
  id: string;
  type: string;
  title: Record<string, string | undefined>;
  providerName: string;
  deadline: string | null;
  rolling: boolean;
  fundingType: string | null;
}

export interface HomeStats {
  openOpportunities: number;
  programmes: number;
  universities: number;
  governorates: number;
  closingSoon: HomeClosingItem[];
}

/** Live numbers for the landing page. Every figure is counted from the database, never typed in. */
export async function getHomeStats(db: Db, now: Date = new Date()): Promise<HomeStats> {
  const [open, [deptRow], [uniRow]] = await Promise.all([
    listPublicOpportunities(db, {}, null, now),
    db.select({ n: count() }).from(departments),
    db.select({ n: count(), governorates: countDistinct(universities.governorate) }).from(universities),
  ]);

  // Confirmed deadlines first (soonest), then rolling listings.
  const dated = open
    .filter((r) => !r.opportunity.rolling && r.opportunity.deadline && r.opportunity.deadlineStatus === "confirmed")
    .sort((a, b) => a.opportunity.deadline!.getTime() - b.opportunity.deadline!.getTime());
  const rolling = open.filter((r) => r.opportunity.rolling);
  const closingSoon = [...dated, ...rolling].slice(0, 4).map(({ opportunity: o }) => ({
    id: o.id,
    type: o.type,
    title: o.title,
    providerName: o.providerName,
    deadline: o.deadline?.toISOString() ?? null,
    rolling: o.rolling,
    fundingType: o.fundingType ?? null,
  }));

  return {
    openOpportunities: open.length,
    programmes: deptRow?.n ?? 0,
    universities: uniRow?.n ?? 0,
    governorates: uniRow?.governorates ?? 0,
    closingSoon,
  };
}
