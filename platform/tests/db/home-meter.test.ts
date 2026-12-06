import { afterEach, describe, expect, it } from "vitest";
import path from "node:path";
import { createDb } from "@/db/client";
import { runMigrations } from "@/db/migrate";
import { queryAdmissions } from "@/lib/admissions/service";
import { importVerifiedCutoffsFromDir } from "@/lib/admissions/import-verified";
import { getCutoffSpread } from "@/lib/home/stats";
import { countAtOrBelow, seriesFor, type MeterSystem } from "@/lib/home/meter";

describe("home average meter matches the admissions checker", () => {
  let close: (() => Promise<void>) | undefined;
  afterEach(async () => {
    await close?.();
    close = undefined;
  });

  it("gives the same count as queryAdmissions' totalMatches for every system/stream/average", async () => {
    const handle = createDb("pglite://memory");
    close = handle.close;
    const db = handle.db;
    await runMigrations(db, "pglite://memory");
    await importVerifiedCutoffsFromDir(db, path.resolve(process.cwd(), "../renisan/public/data"), {
      limitPerFile: 80,
    });

    const spread = await getCutoffSpread(db);
    const systems: MeterSystem[] = ["all", "federal", "krg"];
    const streams = ["scientific", "literary", "applied", "vocational"];
    const averages = [55, 70.5, 82.25, 90, 95.43, 101.5];
    let compared = 0;
    for (const system of systems)
      for (const stream of streams)
        for (const average of averages) {
          const checker = await queryAdmissions(db, { average, system, stream });
          expect(
            countAtOrBelow(seriesFor(spread, system, stream), average),
            `${system}/${stream}/${average}`,
          ).toBe(checker.totalMatches);
          compared++;
        }
    expect(compared).toBe(72);
  }, 60_000);
});
