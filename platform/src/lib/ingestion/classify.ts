// ============================================
// Renisan Platform — rule-based classifier for harvested opportunities.
//
// Decides whether an item found online is relevant to our audience (students in Iraq
// and the Kurdistan Region) and pre-fills what an editor would otherwise type by hand:
// Iraqi eligibility, deadline, levels, funding, host country and type.
//
// Hard rule (data honesty): nothing here is ever published directly. Everything we infer
// is a suggestion for the editor queue. Unknown stays unknown: "unclear" eligibility,
// "estimated" deadlines, empty arrays.
// ============================================

export type OppType =
  "scholarship" | "exchange" | "fellowship" | "internship" | "competition" | "training" | "job";

export interface ClassifyInput {
  title: string;
  summary: string;
  /** Plain text of the full post or page body (may be empty). */
  body: string;
  /** Source only publishes things aimed at Iraq (e.g. the US Embassy in Iraq). */
  iraqFocusedSource: boolean;
  /** Source is official (vs an aggregator lead that must be confirmed on the official site). */
  officialSource: boolean;
  now: Date;
}

export interface ClassifyResult {
  /** false = drop the item; it is not for our audience or is already closed. */
  keep: boolean;
  dropReason?: string;
  iraqiEligibility: "yes" | "unclear";
  type: OppType;
  levels: string[];
  fundingType: "full" | "partial" | "stipend" | null;
  countries: string[];
  deadline: Date | null;
  /** 0–100: how likely this is a real, open, Iraqi-eligible opportunity. Sorts the editor queue. */
  score: number;
  /** Short codes explaining the score to editors. */
  signals: string[];
}

// ---------- Eligibility ----------

const IRAQ_RE =
  /\b(iraq|iraqi|iraqis|kurdistan|kurdish region|krg|erbil|baghdad|basra|basrah|mosul|sulaymaniyah|sulaimani|duhok|kirkuk|najaf|karbala)\b|العراق|عراقي|كوردستان|كردستان/i;

// On Iraq-focused sources every post mentions Iraq, so only wording about Iraqi applicants counts.
const IRAQI_APPLICANTS_RE =
  /\b(iraqi|iraqis)\s+(students|citizens|nationals|youth|applicants|candidates|professionals|women|graduates|teachers|researchers|journalists|scholars)\b|\b(for|from) iraq\b|\bstudents (in|from) (iraq|the kurdistan region)\b|للطلبة العراقيين|للعراقيين/i;

const IRAQ_EXCLUDED_RE =
  /\b(except|excluding|excludes|not eligible|ineligible|not open to|cannot apply)\b[^.]{0,160}\b(iraq|iraqi|iraqis)\b/i;

const OPEN_ALL_RE =
  /\b(all (countries|nationalities)|any (country|nationality)|(from|around|across|all over) the world|all around the world|regardless of (their |your )?(nationality|citizenship|country)|(citizens|nationals|applicants|students|candidates|youth|people) (of|from) all (countries|nations|nationalities)|no (nationality|country) restrictions?|open (globally|worldwide)|worldwide applicants|global (call|applicants)|candidates from all)\b/i;

const BROAD_RE =
  /\b(developing (countries|nations|economies)|low[- ]and[- ]middle[- ]income|lmics?|middle east|mena region|\bmena\b|arab (countries|states|world|region|youth)|oic member|global south|conflict[- ]affected|refugees?|international (students|applicants|candidates)|non[- ](eu|eea)( students| applicants| nationals)?|overseas students)\b/i;

// Wording that limits an opportunity to groups that do not include Iraqis.
const RESTRICT_RES: RegExp[] = [
  /\b(only|exclusively) (open|available) to (citizens|nationals|residents|students) (of|from)\b/i,
  /(?<![-\w])(?<!non )(u\.?s\.?|american|uk|british|eu|eea|european|canadian|australian|new zealand|indian|pakistani|nigerian|kenyan|ghanaian|south african|african|asian|latin american|chinese|indonesian|bangladeshi|filipino|vietnamese|turkish|egyptian) (citizens|nationals|residents|permanent residents)( only)?\b/i,
  /\bmust (be|hold) (a |an )?(u\.?s\.?|uk|british|eu|eea|canadian|australian|indian|pakistani|nigerian) (citizen|national|resident|passport)/i,
  /\bfor (southern |sub-saharan |west |east |north )?africans?\b/i,
  /\b(sub-saharan|southern|west|east) africa(n)? (countries|students|nationals|applicants)\b/i,
  /\b(african|caribbean|pacific island|latin american|south asian|asean|southeast asian|central asian|balkan|western balkans|eastern partnership) (countries|students|nationals|applicants|citizens|youth)\b/i,
  /\bcommonwealth (countries|country|citizens|citizen|nationals|students|member states)\b/i,
  /\bcommonwealth (shared |master'?s |phd |split-site |distance learning |professional )?(scholarships?|fellowships?)\b/i,
  /\b(home|domestic) (students|applicants)( only)?\b/i,
  /\bdomiciled in (africa|india|the uk|the eu|south asia)\b/i,
  /\b(citizens|nationals|residents) of (the )?(united states|usa|u\.s\.|united kingdom|uk|european union|eu|eea|canada|australia|india|pakistan|nigeria|kenya|ghana|bangladesh|indonesia|philippines|vietnam|egypt|china)\b/i,
];

// ---------- Deadline ----------

const MONTHS: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};
const MONTH =
  "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";
const DAY = "(\\d{1,2})(?:st|nd|rd|th)?";
const DATE_DMY = new RegExp(`\\b${DAY}\\s+(?:of\\s+)?${MONTH},?\\s+(\\d{4})\\b`, "gi");
const DATE_MDY = new RegExp(`\\b${MONTH}\\s+${DAY},?\\s+(\\d{4})\\b`, "gi");
const DATE_ISO = /\b(\d{4})-(\d{2})-(\d{2})\b/g;
const DEADLINE_KW =
  /\b(deadline|apply by|apply before|applications? (close|closes|closing|due|must be submitted)|closing date|due date|last date|submission date|submit (your application )?by|open until)\b/gi;
const VARIES_RE =
  /\b(deadline[s]? (vary|varies|var(y|ies) by)|rolling (basis|admissions?|deadline)|open until filled|no fixed deadline)\b/i;

/** 23:59 Asia/Baghdad on that calendar day, the same convention as the verified importer. */
function baghdadEndOfDay(y: number, m: number, d: number): Date | null {
  if (m < 0 || m > 11 || d < 1 || d > 31 || y < 2000 || y > 2100) return null;
  const date = new Date(Date.UTC(y, m, d, 20, 59, 59));
  return date.getUTCDate() === d ? date : null; // rejects 31 Feb etc.
}

function datesIn(text: string): Date[] {
  const out: Date[] = [];
  for (const m of text.matchAll(DATE_DMY)) {
    const d = baghdadEndOfDay(Number(m[3]), MONTHS[m[2]!.toLowerCase().replace(".", "")] ?? -1, Number(m[1]));
    if (d) out.push(d);
  }
  for (const m of text.matchAll(DATE_MDY)) {
    const d = baghdadEndOfDay(Number(m[3]), MONTHS[m[1]!.toLowerCase().replace(".", "")] ?? -1, Number(m[2]));
    if (d) out.push(d);
  }
  for (const m of text.matchAll(DATE_ISO)) {
    const d = baghdadEndOfDay(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (d) out.push(d);
  }
  return out;
}

/**
 * Dates that follow a deadline keyword (within ~140 characters).
 * Returns the earliest upcoming one, or `passed` when every stated deadline is in the past.
 */
export function extractDeadline(text: string, now: Date): { deadline: Date | null; passed: boolean } {
  const found: Date[] = [];
  for (const m of text.matchAll(DEADLINE_KW)) {
    const start = m.index ?? 0;
    found.push(...datesIn(text.slice(start, start + 140)));
  }
  if (found.length === 0) return { deadline: null, passed: false };
  const upcoming = found.filter((d) => d.getTime() > now.getTime()).sort((a, b) => a.getTime() - b.getTime());
  return upcoming.length > 0 ? { deadline: upcoming[0]!, passed: false } : { deadline: null, passed: true };
}

// ---------- Levels, funding, type, host country ----------

export function extractLevels(text: string): string[] {
  const out = new Set<string>();
  if (/\b(bachelor'?s?|undergraduate|undergrad|first degree|b\.?sc|b\.?a\.?)\b/i.test(text)) {
    out.add("grade12");
    out.add("undergrad");
  }
  if (
    /\b(master'?s?|msc|m\.?sc|mba|ma\b|llm|postgraduate|phd|ph\.d|doctoral|doctorate|postdoc|post-doctoral|graduate (students|study|degree))\b/i.test(
      text,
    )
  ) {
    out.add("graduate");
  }
  if (/\b(high school|secondary school|grade (11|12)|pre-?university)\b/i.test(text)) out.add("grade12");
  return [...out];
}

export function extractFunding(text: string): "full" | "partial" | "stipend" | null {
  if (
    /\b(fully[- ]funded|full scholarship|full funding|covers? (all|full) (costs|expenses|tuition and living))\b/i.test(
      text,
    )
  ) {
    return "full";
  }
  if (
    /\b(partial(ly)?[- ]funded|partial (funding|scholarship|tuition)|tuition (fee )?(waiver|reduction|discount)|(\d{1,2}|fifty|half)% (tuition|fee))\b/i.test(
      text,
    )
  ) {
    return "partial";
  }
  if (/\b(stipend|monthly allowance|living allowance|travel grant)\b/i.test(text)) return "stipend";
  return null;
}

export function detectType(title: string): OppType {
  const t = title.toLowerCase();
  if (/\bfellowships?\b/.test(t)) return "fellowship";
  if (/\binternships?\b|\btraineeships?\b/.test(t)) return "internship";
  if (/\b(exchange|summer school|winter school|youth leadership program)\b/.test(t)) return "exchange";
  if (/\b(competition|contest|challenge|award|awards|prize|hackathon|olympiad)\b/.test(t))
    return "competition";
  if (/\b(training|workshop|course|bootcamp|summit|conference|camp|academy)\b/.test(t)) return "training";
  if (/\b(vacancy|job|position|hiring|recruitment)\b/.test(t)) return "job";
  return "scholarship";
}

const COUNTRY_NAMES: [RegExp, string][] = [
  [/\b(uk|u\.k\.|united kingdom|britain|england|scotland|wales)\b/i, "GB"],
  [/\b(usa|u\.s\.a?\.?|united states|america)\b/i, "US"],
  [/\bgermany\b/i, "DE"],
  [/\bfrance\b/i, "FR"],
  [/\bnetherlands\b/i, "NL"],
  [/\bbelgium\b/i, "BE"],
  [/\bsweden\b/i, "SE"],
  [/\bnorway\b/i, "NO"],
  [/\bfinland\b/i, "FI"],
  [/\bdenmark\b/i, "DK"],
  [/\bitaly\b/i, "IT"],
  [/\bspain\b/i, "ES"],
  [/\bswitzerland\b/i, "CH"],
  [/\baustria\b/i, "AT"],
  [/\bhungary\b/i, "HU"],
  [/\b(turkey|türkiye|turkiye)\b/i, "TR"],
  [/\bchina\b/i, "CN"],
  [/\bjapan\b/i, "JP"],
  [/\b(south korea|korea)\b/i, "KR"],
  [/\btaiwan\b/i, "TW"],
  [/\baustralia\b/i, "AU"],
  [/\bnew zealand\b/i, "NZ"],
  [/\bcanada\b/i, "CA"],
  [/\bireland\b/i, "IE"],
  [/\bpoland\b/i, "PL"],
  [/\bczech/i, "CZ"],
  [/\bportugal\b/i, "PT"],
  [/\bmalaysia\b/i, "MY"],
  [/\bsingapore\b/i, "SG"],
  [/\bsaudi arabia\b/i, "SA"],
  [/\b(uae|united arab emirates|dubai|abu dhabi)\b/i, "AE"],
  [/\bqatar\b/i, "QA"],
  [/\bjordan\b/i, "JO"],
  [/\begypt\b/i, "EG"],
  [/\bindia\b/i, "IN"],
  [/\bbrunei\b/i, "BN"],
  [/\bromania\b/i, "RO"],
  [/\brussia\b/i, "RU"],
  [/\bestonia\b/i, "EE"],
  [/\bslovakia\b/i, "SK"],
  [/\bslovenia\b/i, "SI"],
  [/\bgreece\b/i, "GR"],
  [/\bcyprus\b/i, "CY"],
  [/\bthailand\b/i, "TH"],
  [/\bindonesia\b/i, "ID"],
  [/\b(iraq|kurdistan)\b/i, "IQ"],
];

function countriesIn(fragment: string): string[] {
  const out: string[] = [];
  for (const [re, code] of COUNTRY_NAMES) if (re.test(fragment) && !out.includes(code)) out.push(code);
  return out;
}

/** Host country: from the title first ("… in Germany", "| UK"), then explicit "Study in / Destination:" lines. */
export function extractHostCountries(title: string, body: string): string[] {
  const titleHit = /\b(?:in|at)\s+([A-Z][\w .&'-]{1,40})|\|\s*([A-Za-z .]{2,30})$/.exec(title);
  const fromTitle = titleHit ? countriesIn(titleHit[1] ?? titleHit[2] ?? "") : [];
  if (fromTitle.length > 0)
    return fromTitle.filter((c) => c !== "IQ" || /\bin (iraq|kurdistan)\b/i.test(title));
  const line =
    /\b(?:study in|study destination|host country|host university country|region|country|location)\s*:?\s+([A-Za-z ,.&'-]{2,60})/i.exec(
      body.slice(0, 3000),
    );
  return line ? countriesIn(line[1] ?? "").slice(0, 3) : [];
}

// ---------- Noise ----------

/** Listicles / weekly round-ups are not single opportunities an editor can verify. */
export function isRoundup(title: string): boolean {
  return /^(top \d+|\d+\+?\s|new scholarships|best |list of|latest |weekly |fully funded scholarships in )/i.test(
    title.trim(),
  );
}

/** "2025 Scholarship…" with no year at or after the current one is an old cycle. */
function isOldCycle(title: string, now: Date): boolean {
  const years = [...title.matchAll(/\b(20\d{2})\b/g)].map((m) => Number(m[1]));
  return years.length > 0 && years.every((y) => y < now.getUTCFullYear());
}

// ---------- Main ----------

export function classifyOpportunity(input: ClassifyInput): ClassifyResult {
  const { title, summary, body, iraqFocusedSource, officialSource, now } = input;
  const text = `${title}\n${summary}\n${body}`;
  const signals: string[] = [];
  const base: Omit<ClassifyResult, "keep" | "score" | "signals" | "iraqiEligibility"> = {
    type: detectType(title),
    levels: extractLevels(`${title} ${summary} ${body.slice(0, 4000)}`),
    fundingType: extractFunding(`${title} ${summary} ${body.slice(0, 6000)}`),
    countries: extractHostCountries(title, body),
    deadline: null,
  };
  const drop = (reason: string): ClassifyResult => ({
    ...base,
    keep: false,
    dropReason: reason,
    iraqiEligibility: "unclear",
    score: 0,
    signals: [reason],
  });

  if (isRoundup(title)) return drop("roundup_post");
  if (isOldCycle(title, now)) return drop("old_cycle");

  const { deadline, passed } = extractDeadline(text, now);
  if (passed) return drop("deadline_passed");
  base.deadline = deadline;

  // Eligibility for students from Iraq / the Kurdistan Region.
  if (IRAQ_EXCLUDED_RE.test(text)) return drop("iraq_excluded");
  const iraqMentioned = iraqFocusedSource ? IRAQI_APPLICANTS_RE.test(text) : IRAQ_RE.test(text);
  const openAll = OPEN_ALL_RE.test(text);
  const broad = BROAD_RE.test(text);
  const restricted = RESTRICT_RES.some((re) => re.test(text));
  // A restriction in the title ("Commonwealth Shared Scholarship", "… for Southern Africans") is decisive.
  const titleRestricted = RESTRICT_RES.some((re) => re.test(title));

  let iraqiEligibility: "yes" | "unclear" = "unclear";
  let score = 10;

  if (iraqMentioned) {
    iraqiEligibility = "yes";
    score += 45;
    signals.push("iraq_mentioned");
  } else if (titleRestricted || (restricted && !openAll)) {
    return drop("restricted_to_other_nationalities");
  } else if (openAll && !restricted) {
    iraqiEligibility = "yes";
    score += 35;
    signals.push("open_to_all_nationalities");
  } else if (openAll || broad) {
    // Pages covering several awards can mix open and restricted wording: keep, but rank low.
    score += restricted ? 5 : 20;
    signals.push(restricted ? "mixed_eligibility_wording" : "international_or_developing_countries");
  } else if (iraqFocusedSource) {
    score += 25;
    signals.push("iraq_focused_source");
  } else {
    // Aggregator item that never says who can apply: too random for our audience.
    return drop("no_eligibility_signal");
  }
  if (iraqFocusedSource && !signals.includes("iraq_focused_source")) score += 10;

  if (deadline) {
    score += 15;
    signals.push("deadline_found");
  } else if (VARIES_RE.test(text)) {
    signals.push("deadline_varies_or_rolling");
  } else {
    signals.push("no_deadline_found");
  }
  if (base.fundingType === "full") score += 10;
  else if (base.fundingType) score += 5;
  if (base.levels.length > 0) score += 5;
  if (officialSource) score += 5;
  else signals.push("lead_source_confirm_official");

  return { ...base, keep: true, iraqiEligibility, score: Math.min(100, score), signals };
}

// ---------- HTML helpers (used on full post bodies / fetched pages) ----------

function decodeEntities(s: string): string {
  return s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#8217;|&#8216;|&rsquo;|&lsquo;|&#39;|&apos;/g, "'")
    .replace(/&#8220;|&#8221;|&ldquo;|&rdquo;/g, '"')
    .replace(/&#8211;|&#8212;|&ndash;|&mdash;/g, "-")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCharCode(Number(n)));
}

/** Plain text from HTML: drops scripts/styles/nav and keeps block breaks as newlines. */
export function htmlToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
      .replace(/<(script|style|noscript|nav|footer|header|aside|form|svg)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<\/(p|div|li|h[1-6]|tr|br)>|<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
}

const TAIL_MARKERS =
  /\b(related posts|related opportunities|you may also like|recent posts|leave a reply|share this|join our social|read more »|also check)\b/i;

/** The article part of a fetched page, so sidebars of other opportunities do not leak into eligibility. */
export function extractArticleHtml(html: string): string {
  const article = /<article\b[\s\S]*?<\/article>/i.exec(html)?.[0];
  const content =
    article ??
    (() => {
      const i = html.search(/class=["'][^"']*(entry-content|post-content|td-post-content|article-content)/i);
      return i >= 0 ? html.slice(i, i + 60_000) : (/<main\b[\s\S]*?<\/main>/i.exec(html)?.[0] ?? "");
    })();
  return content;
}

/** Cut the text at the first "related posts" style marker. */
export function trimTail(text: string): string {
  const i = text.search(TAIL_MARKERS);
  return i > 400 ? text.slice(0, i) : text;
}

/** An "Official website / Apply now" link that leaves the aggregator's own site. */
export function extractOfficialLink(html: string, pageUrl: string): string | null {
  let pageHost = "";
  try {
    pageHost = new URL(pageUrl).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
  for (const m of html.matchAll(/<a\b[^>]*href=["'](https:\/\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const label = htmlToText(m[2] ?? "").toLowerCase();
    if (
      !/official (site|website|link|page|announcement)|apply (now|here|online)|application (link|portal|form)|visit (the )?(official )?website/.test(
        label,
      )
    ) {
      continue;
    }
    try {
      const host = new URL(m[1]!).hostname.replace(/^www\./, "");
      if (
        host !== pageHost &&
        !/facebook|twitter|x\.com|instagram|linkedin|whatsapp|telegram|youtube/.test(host)
      ) {
        return m[1]!;
      }
    } catch {
      // ignore malformed hrefs
    }
  }
  return null;
}
