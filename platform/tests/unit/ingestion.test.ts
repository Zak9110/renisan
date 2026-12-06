import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createDb, type Db } from "@/db/client";
import { runMigrations } from "@/db/migrate";
import { ingestionRuns, opportunities, users } from "@/db/schema";
import {
  checkScamRedFlags,
  parseReliefWebJson,
  parseRssXml,
  runDailyIngestion,
  type SourceFetcher,
} from "@/lib/ingestion/daily";

const URL_ = "pglite://memory";
let db: Db;
let close: () => Promise<void>;
let editorId: string;

beforeAll(async () => {
  ({ db, close } = createDb(URL_));
  await runMigrations(db, URL_);
  const [u] = await db.insert(users).values({ email: "ing-editor@example.org", role: "editor" }).returning();
  editorId = u!.id;
});
afterAll(async () => close());

describe("daily 24h ingestion engine", () => {
  it("detects scam red flags (fees, guarantees, upfront bank info)", () => {
    expect(
      checkScamRedFlags("Pay a $50 processing fee to claim your 100% guaranteed scholarship").flagged,
    ).toBe(true);
    expect(checkScamRedFlags("Fully funded Master's scholarship in Germany for Iraqi students").flagged).toBe(
      false,
    );
  });

  it("parses RSS 2.0, Atom, and ReliefWeb v2 JSON cleanly", () => {
    const rss = parseRssXml(
      `<rss><channel><item><title><![CDATA[Fulbright Iraq Scholarship]]></title><link>https://iq.usembassy.gov/fulbright</link><description>Master study</description></item></channel></rss>`,
      "US Embassy",
    );
    expect(rss).toHaveLength(1);
    expect(rss[0]?.title).toBe("Fulbright Iraq Scholarship");

    const rw = parseReliefWebJson({
      data: [
        {
          fields: {
            title: "Leadership Training Grant in Erbil",
            url: "https://reliefweb.int/training/999",
            body: "Free youth fellowship",
            source: [{ name: "UNDP" }],
          },
        },
      ],
    });
    expect(rw).toHaveLength(1);
    expect(rw[0]?.providerName).toBe("UNDP");
  });

  it("auto-expires passed confirmed listings and queues new online items strictly as in_review", async () => {
    const now = new Date("2026-11-20T12:00:00Z");

    // Seed one confirmed expired published listing
    const [exp] = await db
      .insert(opportunities)
      .values({
        type: "scholarship",
        title: { en: "SAMPLE — Past Confirmed Listing" },
        providerName: "SAMPLE — Foundation",
        sourceUrl: "https://example.org/expired-confirmed",
        deadline: new Date("2026-11-01T00:00:00Z"),
        deadlineStatus: "confirmed",
        rolling: false,
        status: "published",
        iraqiEligibility: "yes",
        verifiedBy: editorId,
        verifiedAt: new Date("2026-10-01T00:00:00Z"),
      })
      .returning();

    const mockFetch: SourceFetcher = async (url) => {
      if (url.includes("reliefweb.int")) {
        return {
          ok: true,
          status: 200,
          text: `<rss><channel>
            <item><title>SAMPLE — Youth Tech Fellowship Iraq</title><link>https://example.org/rw-fellowship-1</link><description>Free fellowship for Iraqi students</description></item>
            <item><title>100% Guaranteed Scholarship with processing fee</title><link>https://example.org/scam-1</link><description>Pay a processing fee now</description></item>
          </channel></rss>`,
        };
      }
      return {
        ok: true,
        status: 200,
        text: `<rss><channel><item><title>SAMPLE — Embassy Exchange Scholarship</title><link>https://example.org/embassy-ex-1</link><description>Exchange for Iraqi students</description></item></channel></rss>`,
      };
    };

    const summary = await runDailyIngestion(db, mockFetch, now);
    expect(summary.expiredCount).toBe(1);
    expect(summary.candidatesQueued).toBe(2);
    expect(summary.scamBlocked).toBe(1);

    const [reloaded] = await db.select().from(opportunities).where(eq(opportunities.id, exp!.id));
    expect(reloaded?.status).toBe("expired");

    const inReview = await db.select().from(opportunities).where(eq(opportunities.status, "in_review"));
    expect(inReview.length).toBeGreaterThanOrEqual(2);
    const rwItem = inReview.find((o) => o.sourceUrl === "https://example.org/rw-fellowship-1");
    expect(rwItem?.type).toBe("training");

    // Running a second time deduplicates already-queued URLs
    const second = await runDailyIngestion(db, mockFetch, now);
    expect(second.candidatesQueued).toBe(0);

    const runs = await db.select().from(ingestionRuns);
    expect(runs.length).toBeGreaterThanOrEqual(2);
  });
  it("screens aggregator leads for Iraqi eligibility and pre-fills fields from the full post", async () => {
    const now = new Date("2026-12-04T09:00:00Z");
    const feed = `<rss><channel>
      <item><title>SAMPLE — Global Leaders Fellowship 2027 in Germany</title><link>https://example.org/agg/global-leaders</link>
        <media:content url="https://cdn.example.org/global-leaders-cover.jpg" medium="image" />
        <description>Fellowship for young leaders</description>
        <content:encoded><![CDATA[<p>The fellowship is open to applicants from all countries. Fully funded.</p>
          <p>Eligible: Master's students.</p><p>Deadline: March 15, 2027</p>
          <p><a href="https://fellowship.example.net/apply">Official Website</a></p>
          <p><iframe src="https://www.youtube.com/embed/abcDEF12345"></iframe></p>
          <p>${"More details about the programme. ".repeat(20)}</p>]]></content:encoded></item>
      <item><title>SAMPLE — Southern Africa Scholarship 2027</title><link>https://example.org/agg/southern-africa</link>
        <description>Scholarship for Southern Africans</description>
        <content:encoded><![CDATA[<p>This scholarship is for Southern Africans only. Deadline: 1 April 2027. ${"Details. ".repeat(80)}</p>]]></content:encoded></item>
      <item><title>SAMPLE — Baghdad Young Scientists Scholarship 2027</title><link>https://example.org/agg/iraq-youth</link>
        <description>Short teaser only</description></item>
    </channel></rss>`;
    const fetched: string[] = [];
    const mockFetch: SourceFetcher = async (url) => {
      fetched.push(url);
      if (url === "https://www.scholars4dev.com/feed/") return { ok: true, status: 200, text: feed };
      if (url === "https://example.org/agg/iraq-youth") {
        return {
          ok: true,
          status: 200,
          text: `<html><body><aside>Other: scholarship for US citizens only</aside><article><p>Open to Iraqi students
            finishing high school. Partial funding. Application deadline: 10 February 2027.</p></article></body></html>`,
        };
      }
      return { ok: true, status: 200, text: "<rss><channel></channel></rss>" };
    };

    const summary = await runDailyIngestion(db, mockFetch, now);
    expect(summary.filteredOut.restricted_to_other_nationalities).toBe(1);

    const rows = await db.select().from(opportunities).where(eq(opportunities.status, "in_review"));
    const global = rows.find((o) => o.sourceUrl === "https://example.org/agg/global-leaders");
    expect(global).toMatchObject({
      type: "fellowship",
      iraqiEligibility: "yes",
      deadlineStatus: "estimated",
      fundingType: "full",
      countries: ["DE"],
      applyUrl: "https://fellowship.example.net/apply",
      imageUrl: "https://cdn.example.org/global-leaders-cover.jpg",
    });
    expect(global?.media).toEqual([
      {
        kind: "video",
        url: "https://www.youtube.com/embed/abcDEF12345",
        thumbnailUrl: "https://i.ytimg.com/vi/abcDEF12345/hqdefault.jpg",
      },
    ]);
    expect(global?.deadline?.toISOString()).toBe("2027-03-15T20:59:59.000Z");
    expect(global?.levels).toContain("graduate");
    expect(global?.ingestSignals).toContain("lead_source_confirm_official");

    expect(rows.find((o) => o.sourceUrl === "https://example.org/agg/southern-africa")).toBeUndefined();

    // Feed had only a teaser, so the page was fetched; the sidebar outside <article> is ignored.
    expect(fetched).toContain("https://example.org/agg/iraq-youth");
    const iraq = rows.find((o) => o.sourceUrl === "https://example.org/agg/iraq-youth");
    expect(iraq).toMatchObject({ iraqiEligibility: "yes", fundingType: "partial" });
    expect(iraq?.levels).toContain("grade12");
    expect(iraq?.ingestScore ?? 0).toBeGreaterThan(global?.ingestScore ?? 100);
  });
});
