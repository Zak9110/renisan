// Dev data only. Everything here is obviously fake (hard rule 1): titles start with "SAMPLE —"
// and every link points at example.org. Never put real scholarship data in this file.
import { createDb, type Db } from "./client";
import { runMigrations } from "./migrate";
import { users, opportunities, eligibilityRules } from "./schema";

export const SAMPLE_PREFIX = "SAMPLE —";

export async function seed(db: Db) {
  const [editor] = await db
    .insert(users)
    .values({ email: "editor@example.org", role: "editor", locale: "en" })
    .onConflictDoNothing()
    .returning();
  const editorId = editor?.id;
  if (!editorId) return { inserted: 0 };

  const now = new Date();
  const rows = await db
    .insert(opportunities)
    .values([
      {
        type: "scholarship",
        title: {
          en: `${SAMPLE_PREFIX} Example Undergraduate Scholarship`,
          ar: `${SAMPLE_PREFIX} منحة جامعية تجريبية`,
          ckb: `${SAMPLE_PREFIX} سکۆلەرشیپی تاقیکاری`,
          kmr: `${SAMPLE_PREFIX} Bursa ceribandinê`,
        },
        summary: { en: "Fake listing for local development." },
        providerName: `${SAMPLE_PREFIX} Example Foundation`,
        sourceUrl: "https://example.org/sample-scholarship",
        imageUrl: "/visuals/type-scholarship.jpg",
        media: [
          {
            kind: "poster",
            url: "/visuals/hero-3d.jpg",
            caption: {
              en: "SAMPLE — Programme overview visual",
              ar: "SAMPLE — ملصق تعريفي تجريبي للبرنامج",
            },
          },
          {
            kind: "image",
            url: "/visuals/type-exchange.jpg",
            caption: {
              en: "SAMPLE — Campus & student exchange highlight",
              ar: "SAMPLE — لمحة تجريبية عن الحرم الجامعي",
            },
          },
        ],
        rolling: true,
        status: "published",
        iraqiEligibility: "yes",
        levels: ["grade12"],
        fundingType: "full",
        needsReview: ["ckb", "kmr"],
        verifiedBy: editorId,
        verifiedAt: now,
        lastCheckedAt: now,
        createdBy: editorId,
      },
      {
        type: "exchange",
        title: { en: `${SAMPLE_PREFIX} Example Exchange (draft, estimated date)` },
        providerName: `${SAMPLE_PREFIX} Example University`,
        sourceUrl: "https://example.org/sample-exchange",
        deadline: new Date(now.getTime() + 60 * 24 * 3600 * 1000),
        deadlineStatus: "estimated",
        status: "draft",
        iraqiEligibility: "unclear",
        levels: ["undergrad"],
        createdBy: editorId,
      },
    ])
    .returning({ id: opportunities.id });

  // A spread of fake published listings so every feed state (types, funding, urgency) shows in dev.
  const day = 24 * 3600 * 1000;
  const extras: {
    type: (typeof opportunities.$inferInsert)["type"];
    en: string;
    ar: string;
    days: number | null;
    funding: "full" | "partial" | "stipend" | "none";
    levels: string[];
    countries: string[];
    eligibility: "yes" | "unclear";
  }[] = [
    {
      type: "scholarship",
      en: "Example Master's Scholarship",
      ar: "منحة ماجستير تجريبية",
      days: 5,
      funding: "full",
      levels: ["graduate"],
      countries: ["DE"],
      eligibility: "yes",
    },
    {
      type: "exchange",
      en: "Example Semester Exchange",
      ar: "تبادل فصلي تجريبي",
      days: 18,
      funding: "full",
      levels: ["undergrad"],
      countries: ["US"],
      eligibility: "yes",
    },
    {
      type: "fellowship",
      en: "Example Leadership Fellowship",
      ar: "زمالة قيادة تجريبية",
      days: 45,
      funding: "stipend",
      levels: ["undergrad", "graduate"],
      countries: ["GB"],
      eligibility: "unclear",
    },
    {
      type: "internship",
      en: "Example Summer Internship",
      ar: "تدريب صيفي تجريبي",
      days: 12,
      funding: "partial",
      levels: ["undergrad"],
      countries: ["IQ"],
      eligibility: "yes",
    },
    {
      type: "competition",
      en: "Example Coding Competition",
      ar: "مسابقة برمجة تجريبية",
      days: 2,
      funding: "none",
      levels: ["grade12", "undergrad"],
      countries: ["IQ"],
      eligibility: "yes",
    },
    {
      type: "training",
      en: "Example Online English Course",
      ar: "دورة إنجليزية تجريبية عبر الإنترنت",
      days: null,
      funding: "full",
      levels: ["grade12", "undergrad", "graduate"],
      countries: [],
      eligibility: "yes",
    },
  ];
  await db.insert(opportunities).values(
    extras.map((e, i) => ({
      type: e.type,
      title: { en: `${SAMPLE_PREFIX} ${e.en}`, ar: `${SAMPLE_PREFIX} ${e.ar}` },
      summary: { en: "Fake listing for local development. Not a real opportunity." },
      providerName: `${SAMPLE_PREFIX} Example Provider ${i + 1}`,
      sourceUrl: `https://example.org/sample-${i + 1}`,
      imageUrl: `/visuals/type-${e.type}.jpg`,
      media:
        i < 2
          ? [
              {
                kind: "poster" as const,
                url: "/visuals/hero-3d.jpg",
                caption: { en: "SAMPLE — Official call visual", ar: "SAMPLE — ملصق الإعلان التجريبي" },
              },
            ]
          : [],
      deadline: e.days == null ? null : new Date(now.getTime() + e.days * day),
      deadlineStatus: e.days == null ? ("unknown" as const) : ("confirmed" as const),
      rolling: e.days == null,
      status: "published" as const,
      iraqiEligibility: e.eligibility,
      levels: e.levels,
      countries: e.countries,
      fundingType: e.funding,
      needsReview: ["ckb", "kmr"],
      verifiedBy: editorId,
      verifiedAt: now,
      lastCheckedAt: now,
      createdBy: editorId,
    })),
  );

  const first = rows[0];
  if (first) {
    await db.insert(eligibilityRules).values({
      opportunityId: first.id,
      field: "gpaPercent",
      operator: "gte",
      value: 80,
      mandatory: true,
      explanation: { en: "Requires an average of 80% or more" },
    });
  }
  return { inserted: rows.length + extras.length };
}

const isMain = import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const { db, close } = createDb(url);
  await runMigrations(db, url);
  const result = await seed(db);
  await close();
  console.log(`Seeded ${result.inserted} SAMPLE opportunities.`);
}
