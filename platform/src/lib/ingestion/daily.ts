// ============================================
// Renisan Platform — Daily 24-Hour Automated Ingestion Engine
// 1. Runs automatic expiry sweep for confirmed passed deadlines.
// 2. Harvests official RSS sources (ReliefWeb Iraq, U.S. Embassy Iraq, GOV.UK Iraq) and
//    scholarship aggregators (tier "lead": must be confirmed on the official site).
// 3. Screens every candidate through scam red-flag rules (docs/SAFEGUARDING-TRUST.md).
// 4. Reads the full post (feed content or the page itself) and classifies it for our audience
//    (lib/ingestion/classify.ts): drops items closed to Iraqi students, expired or round-ups, and
//    pre-fills eligibility, deadline, levels, funding and host country for the editor.
// 5. Deduplicates against existing opportunities and inserts new leads as
//    status = "in_review" (NEVER auto-published without editor verification).
// ============================================

import { request as httpsRequest } from "node:https";
import { eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { ingestionRuns, ingestionSources, opportunities } from "@/db/schema";
import { expirePassedOpportunitiesDetailed } from "@/lib/opportunities/service";
import {
  extractMediaFromHtmlPage,
  extractMediaFromRssBlock,
  mergeExtractedMedia,
  normalizeExtractedImageUrl,
  type OpportunityMediaItem,
} from "@/lib/media";
import {
  classifyOpportunity,
  extractArticleHtml,
  extractOfficialLink,
  htmlToText,
  isRoundup,
  trimTail,
} from "./classify";

export interface RawFeedItem {
  title: string;
  url: string;
  summary: string;
  providerName: string;
  publishedAt?: string;
  /** Full post HTML when the feed carries it (RSS content:encoded / Atom content). */
  contentHtml?: string;
  imageUrl?: string | null;
  media?: OpportunityMediaItem[];
}

export interface ScamCheckResult {
  flagged: boolean;
  reasons: string[];
}

const SCAM_PATTERNS: { reason: string; re: RegExp }[] = [
  {
    reason: "application_or_processing_fee",
    re: /\b(processing fee|disbursement fee|redemption fee|pay to apply|registration fee for scholarship)\b/i,
  },
  {
    reason: "guaranteed_award_claim",
    re: /\b(100%\s*guaranteed|guaranteed scholarship|guaranteed admission|money[\s-]back guarantee)\b/i,
  },
  {
    reason: "bank_card_upfront",
    re: /\b(send bank details|credit card required to claim|wire transfer fee)\b/i,
  },
  {
    reason: "fake_urgency",
    re: /\b(you have been selected|act in the next 2 hours|claim your prize now)\b/i,
  },
];

/** Hard rule 4 / SAFEGUARDING-TRUST: catches common scholarship scam signals before queueing. */
export function checkScamRedFlags(text: string): ScamCheckResult {
  const reasons: string[] = [];
  for (const p of SCAM_PATTERNS) {
    if (p.re.test(text)) reasons.push(p.reason);
  }
  return { flagged: reasons.length > 0, reasons };
}

function decodeXml(raw: string): string {
  return (
    raw
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
      .replace(/<[^>]+>/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
      // Feeds often entity-escape their HTML (&lt;div&gt;), so strip tags again after decoding
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  );
}

function rawTag(block: string, tag: string): string {
  const m = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i").exec(block);
  const raw = (m?.[1] ?? "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  // Atom/RSS often entity-escape the HTML body
  return /&lt;\w/.test(raw)
    ? raw
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, "&")
    : raw;
}

function tagText(block: string, tag: string): string {
  const m = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i").exec(block);
  return m ? decodeXml(m[1] ?? "") : "";
}

export function parseRssXml(xml: string, fallbackProvider: string): RawFeedItem[] {
  const out: RawFeedItem[] = [];
  const rss = [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].map((m) => m[1] ?? "");
  const atom =
    rss.length === 0 ? [...xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/gi)].map((m) => m[1] ?? "") : [];

  for (const b of rss) {
    const title = tagText(b, "title");
    const url = tagText(b, "link") || tagText(b, "guid");
    const summary = tagText(b, "description").slice(0, 400);
    const publishedAt = tagText(b, "pubDate") || undefined;
    const contentHtml = rawTag(b, "content:encoded") || undefined;
    if (title && /^https?:\/\//.test(url)) {
      const descHtml = rawTag(b, "description");
      const extracted = extractMediaFromRssBlock(b, url, `${contentHtml ?? ""}\n${descHtml}`);
      out.push({
        title,
        url,
        summary,
        providerName: fallbackProvider,
        publishedAt,
        contentHtml,
        imageUrl: extracted.imageUrl,
        media: extracted.media,
      });
    }
  }
  for (const b of atom) {
    const title = tagText(b, "title");
    const hrefMatch = /<link\b[^>]*\bhref=["']([^"']+)["']/i.exec(b);
    const url = decodeXml(hrefMatch?.[1] ?? "") || tagText(b, "id");
    const summary = (tagText(b, "summary") || tagText(b, "content")).slice(0, 400);
    const publishedAt = tagText(b, "published") || tagText(b, "updated") || undefined;
    const contentHtml = rawTag(b, "content") || undefined;
    if (title && /^https?:\/\//.test(url)) {
      const sumHtml = rawTag(b, "summary");
      const extracted = extractMediaFromRssBlock(b, url, `${contentHtml ?? ""}\n${sumHtml}`);
      out.push({
        title,
        url,
        summary,
        providerName: fallbackProvider,
        publishedAt,
        contentHtml,
        imageUrl: extracted.imageUrl,
        media: extracted.media,
      });
    }
  }
  return out;
}

export function parseReliefWebJson(payload: unknown): RawFeedItem[] {
  if (!payload || typeof payload !== "object") return [];
  const data = (payload as { data?: unknown }).data;
  if (!Array.isArray(data)) return [];
  const out: RawFeedItem[] = [];
  for (const row of data) {
    const f = (row as { fields?: Record<string, unknown> })?.fields;
    if (!f) continue;
    const title = typeof f.title === "string" ? f.title.trim() : "";
    const url = typeof f.url === "string" ? f.url.trim() : "";
    const body = typeof f.body === "string" ? decodeXml(f.body).slice(0, 400) : "";
    const sources = Array.isArray(f.source) ? (f.source as { name?: string }[]) : [];
    const providerName = sources[0]?.name || "ReliefWeb Iraq";
    const headlineImage = (f.headline as { image?: { url?: string } } | undefined)?.image?.url;
    const imageUrl = normalizeExtractedImageUrl(headlineImage, url);
    if (title && /^https?:\/\//.test(url)) {
      out.push({ title, url, summary: body, providerName, imageUrl, media: [] });
    }
  }
  return out;
}

interface DefaultSource {
  slug: string;
  name: string;
  kind: string;
  tier: "official" | "lead";
  url: string;
  /** Everything this source publishes is aimed at people in Iraq. */
  iraqFocused: boolean;
}

const DEFAULT_SOURCES: DefaultSource[] = [
  {
    // The ReliefWeb API (api.reliefweb.int/v2) now returns 403 unless the appname is pre-approved by
    // ReliefWeb, so we use the public RSS feed filtered to Iraq (country C122) instead.
    slug: "reliefweb-iraq-training",
    name: "ReliefWeb Iraq Trainings (UN OCHA)",
    kind: "rss",
    tier: "official",
    url: "https://reliefweb.int/training/rss.xml?advanced-search=%28C122%29",
    iraqFocused: true,
  },
  {
    slug: "us-embassy-iraq-rss",
    name: "U.S. Embassy & Consulate in Iraq",
    kind: "rss",
    tier: "official",
    url: "https://iq.usembassy.gov/feed/",
    iraqFocused: true,
  },
  {
    // UK government news for Iraq (Chevening and other UK-funded calls are announced here).
    slug: "govuk-iraq-news",
    name: "GOV.UK: UK and Iraq",
    kind: "rss",
    tier: "official",
    url: "https://www.gov.uk/search/news-and-communications.atom?world_locations%5B%5D=iraq",
    iraqFocused: true,
  },
  // Aggregators (tier "lead"): broad international calls. Each item is screened for Iraqi
  // eligibility and the editor must confirm it on the official site before publishing.
  {
    slug: "scholars4dev",
    name: "Scholars4Dev",
    kind: "rss",
    tier: "lead",
    url: "https://www.scholars4dev.com/feed/",
    iraqFocused: false,
  },
  {
    slug: "opportunities-circle",
    name: "Opportunities Circle",
    kind: "rss",
    tier: "lead",
    url: "https://opportunitiescircle.com/feed/",
    iraqFocused: false,
  },
  {
    slug: "opportunities-corners",
    name: "Opportunities Corners",
    kind: "rss",
    tier: "lead",
    url: "https://opportunitiescorners.com/feed/",
    iraqFocused: false,
  },
  {
    slug: "opportunity-desk",
    name: "Opportunity Desk",
    kind: "rss",
    tier: "lead",
    url: "https://opportunitydesk.org/feed/",
    iraqFocused: false,
  },
  {
    slug: "scholarship-roar",
    name: "Scholarship Roar",
    kind: "rss",
    tier: "lead",
    url: "https://scholarshiproar.com/feed/",
    iraqFocused: false,
  },
  {
    slug: "mladiinfo",
    name: "Mladiinfo",
    kind: "rss",
    tier: "lead",
    url: "https://www.mladiinfo.eu/feed/",
    iraqFocused: false,
  },
];

/** Page fetches per source per run, for items whose feed does not carry the full text. */
const MAX_PAGE_FETCHES_PER_SOURCE = 15;

const OPP_SIGNAL =
  /\b(scholarships?|fellowships?|exchange|grants?|training|fulbright|chevening|erasmus|daad|ugrad|iylep|internships?|studentships?|summer school|bootcamp|competition|award|prize|call for (applications|participants)|programme|program|masters?|phd|bursary|bursaries)\b/i;

export type SourceFetcher = (url: string) => Promise<{ ok: boolean; text: string; status: number }>;

/**
 * Plain node:https GET, used as a fallback when Node's fetch (undici) is rejected:
 * - iq.usembassy.gov sends response headers larger than fetch's 16 KB limit (UND_ERR_HEADERS_OVERFLOW);
 *   node:https lets us raise the limit per request instead of needing NODE_OPTIONS in every deployment.
 * - reliefweb.int's firewall intermittently answers fetch with 406 while node:https gets 200.
 */
function httpsGet(
  url: string,
  headers: Record<string, string>,
  redirectsLeft = 3,
): Promise<{ ok: boolean; status: number; text: string }> {
  return new Promise((resolve, reject) => {
    const req = httpsRequest(
      url,
      { method: "GET", headers, maxHeaderSize: 64 * 1024, timeout: 15_000 },
      (res) => {
        const status = res.statusCode ?? 0;
        const location = res.headers.location;
        if (status >= 300 && status < 400 && location && redirectsLeft > 0) {
          res.resume();
          const next = new URL(location, url).toString();
          if (!next.startsWith("https://")) return reject(new Error("refusing non-https redirect"));
          return resolve(httpsGet(next, headers, redirectsLeft - 1));
        }
        const ok = status >= 200 && status < 300;
        const chunks: Buffer[] = [];
        res.on("data", (c: Buffer) => chunks.push(c));
        res.on("end", () => resolve({ ok, status, text: ok ? Buffer.concat(chunks).toString("utf8") : "" }));
        res.on("error", reject);
      },
    );
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", reject);
    req.end();
  });
}

// Statuses where retrying the same request through node:https (different client fingerprint) helps
const FETCH_REJECTED_STATUSES = new Set([406, 429, 503]);

function requestHeaders(ua: string): Record<string, string> {
  return {
    "user-agent": ua,
    accept:
      "application/rss+xml,application/atom+xml,application/xml,text/xml,application/json;q=0.9,*/*;q=0.8",
    "accept-language": "en-US,en;q=0.9,ar;q=0.8",
  };
}

function isHeadersOverflow(err: unknown): boolean {
  const cause = (err as { cause?: { code?: string } })?.cause;
  return cause?.code === "UND_ERR_HEADERS_OVERFLOW";
}

const defaultFetcher: SourceFetcher = async (url) => {
  const attempt = async (ua: string) => {
    const headers = requestHeaders(ua);
    try {
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(15_000) });
      return { ok: res.ok, status: res.status, text: res.ok ? await res.text() : "" };
    } catch (err) {
      if (isHeadersOverflow(err) && url.startsWith("https://")) return httpsGet(url, headers);
      throw err;
    }
  };
  const ownUa = "Mozilla/5.0 (compatible; RenisanPlatform/1.0)";
  let first = await attempt(ownUa);
  if (!first.ok && FETCH_REJECTED_STATUSES.has(first.status) && url.startsWith("https://")) {
    first = await httpsGet(url, requestHeaders(ownUa));
  }
  if (!first.ok && (first.status === 403 || first.status === 412)) {
    return attempt(
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    );
  }
  return first;
};

const GENERIC_TITLE_WORDS = new Set(
  "a an the and or of for in at to on with by from university universities scholarship scholarships fellowship fellowships program programme programs programmes study studies international students student fully funded funding partial award awards grant grants call open applications".split(
    " ",
  ),
);

function titleTokens(title: string): Set<string> {
  return new Set(
    title
      .toLowerCase()
      .replace(/\b20\d{2}(-\d{2,4})?\b/g, " ")
      .split(/[^\p{L}\p{N}]+/u)
      .filter((w) => w.length > 1 && !GENERIC_TITLE_WORDS.has(w) && !w.startsWith("sample")),
  );
}

/** Jaccard similarity of distinctive title words. */
function titleSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const w of a) if (b.has(w)) inter++;
  return inter / (a.size + b.size - inter);
}

export interface DailyIngestionSummary {
  expiredCount: number;
  expiredIds: string[];
  sourcesChecked: number;
  itemsFetched: number;
  candidatesQueued: number;
  scamBlocked: number;
  /** Items dropped as not relevant for Iraqi students (closed to Iraqis, expired, round-ups…), by reason. */
  filteredOut: Record<string, number>;
  errors: string[];
}

/**
 * Runs the complete 24-hour sync: expiry sweep + multi-source online harvest into `in_review`.
 */
export async function runDailyIngestion(
  db: Db,
  fetcher: SourceFetcher = defaultFetcher,
  now: Date = new Date(),
): Promise<DailyIngestionSummary> {
  const { count: expiredCount, expiredIds } = await expirePassedOpportunitiesDetailed(db, now);

  // Upsert default official sources so fixes to their URL/kind reach already-seeded databases.
  // `enabled` is left untouched so an editor can still switch a default source off.
  for (const s of DEFAULT_SOURCES) {
    await db
      .insert(ingestionSources)
      .values({ slug: s.slug, name: s.name, kind: s.kind, tier: s.tier, url: s.url })
      .onConflictDoUpdate({
        target: ingestionSources.slug,
        set: { name: s.name, kind: s.kind, tier: s.tier, url: s.url },
      });
  }

  const activeSources = await db.select().from(ingestionSources).where(eq(ingestionSources.enabled, true));

  const existingOpps = await db
    .select({ sourceUrl: opportunities.sourceUrl, title: opportunities.title })
    .from(opportunities);
  const knownUrls = new Set(existingOpps.map((o) => o.sourceUrl.replace(/\/+$/, "").toLowerCase()));
  // Different aggregators post the same call under different URLs: flag near-identical titles.
  const knownTitles = existingOpps.map((o) => titleTokens(o.title.en ?? ""));

  let itemsFetched = 0;
  let candidatesQueued = 0;
  let scamBlocked = 0;
  const filteredOut: Record<string, number> = {};
  const errors: string[] = [];
  const iraqFocusedSlugs = new Set(DEFAULT_SOURCES.filter((d) => d.iraqFocused).map((d) => d.slug));

  for (const src of activeSources) {
    const startedAt = new Date();
    try {
      const res = await fetcher(src.url);
      if (!res.ok) {
        const msg = `${src.slug}: HTTP ${res.status}`;
        errors.push(msg);
        await db
          .update(ingestionSources)
          .set({ consecutiveFailures: src.consecutiveFailures + 1 })
          .where(eq(ingestionSources.id, src.id));
        await db.insert(ingestionRuns).values({
          sourceId: src.id,
          kind: "daily_harvest",
          startedAt,
          finishedAt: new Date(),
          error: msg,
        });
        continue;
      }

      const rawItems =
        src.kind === "reliefweb_api"
          ? parseReliefWebJson(JSON.parse(res.text))
          : parseRssXml(res.text, src.name);

      itemsFetched += rawItems.length;
      let queuedForSource = 0;

      let pageFetches = 0;
      const official = src.tier === "official";
      const iraqFocused = iraqFocusedSlugs.has(src.slug);

      for (const item of rawItems) {
        const headline = `${item.title} ${item.summary}`;
        if (!OPP_SIGNAL.test(headline)) continue;
        if (isRoundup(item.title)) {
          filteredOut.roundup_post = (filteredOut.roundup_post ?? 0) + 1;
          continue;
        }

        const normUrl = item.url.replace(/\/+$/, "").toLowerCase();
        if (knownUrls.has(normUrl)) continue;

        // Full text: the feed's own content, else the page itself (aggregators only; official feeds
        // already carry what we need and their pages are heavy).
        let html = item.contentHtml ?? "";
        let fetchedPageHtml = "";
        if (htmlToText(html).length < 600 && !official && pageFetches < MAX_PAGE_FETCHES_PER_SOURCE) {
          pageFetches++;
          try {
            const page = await fetcher(item.url);
            if (page.ok) {
              fetchedPageHtml = page.text;
              html = extractArticleHtml(page.text) || html;
            }
          } catch {
            // keep whatever the feed gave us
          }
        }
        const rssMedia = { imageUrl: item.imageUrl ?? null, media: item.media ?? [] };
        const pageMedia = fetchedPageHtml
          ? extractMediaFromHtmlPage(fetchedPageHtml, html, item.url)
          : { imageUrl: null, media: [] };
        const finalMedia = mergeExtractedMedia(pageMedia, rssMedia);
        const body = trimTail(htmlToText(html)).slice(0, 20_000);

        const scam = checkScamRedFlags(`${headline} ${body}`);
        if (scam.flagged) {
          scamBlocked++;
          continue;
        }

        const c = classifyOpportunity({
          title: item.title,
          summary: item.summary,
          body,
          iraqFocusedSource: iraqFocused,
          officialSource: official,
          now,
        });
        if (!c.keep) {
          const reason = c.dropReason ?? "dropped";
          filteredOut[reason] = (filteredOut[reason] ?? 0) + 1;
          continue;
        }
        knownUrls.add(normUrl);

        const officialLink = official ? null : extractOfficialLink(html, item.url);
        const tokens = titleTokens(item.title);
        const possibleDuplicate = knownTitles.some((k) => titleSimilarity(k, tokens) >= 0.65);
        knownTitles.push(tokens);
        const signals = [
          ...c.signals,
          ...(officialLink ? ["official_link_found"] : []),
          ...(possibleDuplicate ? ["possible_duplicate"] : []),
        ];
        const score = possibleDuplicate ? Math.max(0, c.score - 10) : c.score;

        // Hard rule: never auto-publish scraped items — always queue as in_review for editor verification.
        // Inferred values are suggestions: the deadline stays "estimated" until an editor confirms it.
        await db.insert(opportunities).values({
          type: src.kind === "reliefweb_api" || src.slug.startsWith("reliefweb") ? "training" : c.type,
          title: { en: item.title },
          summary: item.summary ? { en: item.summary } : null,
          providerName: item.providerName.slice(0, 200),
          sourceUrl: item.url,
          applyUrl: officialLink ?? item.url,
          imageUrl: finalMedia.imageUrl,
          media: finalMedia.media,
          deadline: c.deadline,
          deadlineStatus: c.deadline ? "estimated" : "unknown",
          rolling: false,
          status: "in_review",
          iraqiEligibility: c.iraqiEligibility,
          levels: c.levels,
          countries: c.countries,
          fundingType: c.fundingType,
          ingestScore: score,
          ingestSignals: signals,
          needsReview: ["ar", "ckb", "kmr"],
        });
        queuedForSource++;
        candidatesQueued++;
      }

      await db
        .update(ingestionSources)
        .set({ lastFetchedAt: new Date(), consecutiveFailures: 0 })
        .where(eq(ingestionSources.id, src.id));

      await db.insert(ingestionRuns).values({
        sourceId: src.id,
        kind: "daily_harvest",
        startedAt,
        finishedAt: new Date(),
        itemsFetched: rawItems.length,
        candidatesQueued: queuedForSource,
        expiredCount,
      });
    } catch (err) {
      const msg = `${src.slug}: ${(err as Error).message}`;
      errors.push(msg);
      await db.insert(ingestionRuns).values({
        sourceId: src.id,
        kind: "daily_harvest",
        startedAt,
        finishedAt: new Date(),
        error: msg,
      });
    }
  }

  return {
    expiredCount,
    expiredIds,
    sourcesChecked: activeSources.length,
    itemsFetched,
    candidatesQueued,
    scamBlocked,
    filteredOut,
    errors,
  };
}
