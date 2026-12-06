// Pure date helpers, safe for client and server components.

const baghdadDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Baghdad",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** The calendar date (YYYY-MM-DD) of an instant in Asia/Baghdad, the timezone the site shows dates in. */
export function baghdadDate(value: string | Date): string {
  return baghdadDay.format(typeof value === "string" ? new Date(value) : value);
}

/**
 * Calendar days from today until the deadline's day, both in Asia/Baghdad.
 * 0 = closes today, negative = already passed, null = no date.
 */
export function daysUntil(deadline: string | Date | null | undefined, now: Date = new Date()): number | null {
  if (!deadline) return null;
  const toUtcMidnight = (ymd: string) => {
    const [y = 0, m = 1, d = 1] = ymd.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtcMidnight(baghdadDate(deadline)) - toUtcMidnight(baghdadDate(now))) / 86_400_000);
}

/** Urgency bucket used to color deadline chips. */
export function deadlineUrgency(days: number | null): "urgent" | "soon" | "later" | "none" {
  if (days == null) return "none";
  if (days <= 7) return "urgent";
  if (days <= 30) return "soon";
  return "later";
}

// Browsers (Chrome, Edge) ship no locale data for Sorani or Kurmanji and fall back to en-US,
// while Node has full ICU. Formatting ckb/kmr through Intl would render differently on the
// server and in the browser (digits, month names) and break hydration. These month names
// are CLDR's, as Node's ICU prints them, and digits stay Western on both sides.
const KURDISH_MONTHS = {
  ckb: [
    "کانوونی دووەم",
    "شوبات",
    "ئازار",
    "نیسان",
    "ئایار",
    "حوزەیران",
    "تەمووز",
    "ئاب",
    "ئەیلوول",
    "تشرینی یەکەم",
    "تشرینی دووەم",
    "کانونی یەکەم",
  ],
  kmr: [
    "rêbendan",
    "sibat",
    "adar",
    "nîsan",
    "gulan",
    "hezîran",
    "tîrmeh",
    "tebax",
    "îlon",
    "cotmeh",
    "mijdar",
    "berfanbar",
  ],
} as const;

function baghdadParts(value: string | Date) {
  const [y = "", m = "1", d = "1"] = baghdadDate(value).split("-");
  return { year: y, monthIndex: Number(m) - 1, day: String(Number(d)) };
}

function isKurdish(locale: string): locale is keyof typeof KURDISH_MONTHS {
  return locale === "ckb" || locale === "kmr";
}

/** A calendar date in Asia/Baghdad, rendered the same on the server and in every browser. */
export function formatDate(value: string | Date, locale: string, style: "medium" | "long" = "medium") {
  if (isKurdish(locale)) {
    const { year, monthIndex, day } = baghdadParts(value);
    const month = KURDISH_MONTHS[locale][monthIndex];
    if (locale === "ckb") return style === "long" ? `${day}ی ${month}ی ${year}` : `${day} ${month} ${year}`;
    return style === "long" ? `${day}ê ${month}a ${year}an` : `${day} ${month} ${year}`;
  }
  return new Intl.DateTimeFormat(locale, { dateStyle: style, timeZone: "Asia/Baghdad" }).format(
    typeof value === "string" ? new Date(value) : value,
  );
}

/** "December 2026" style heading in Asia/Baghdad, hydration-safe for every locale. */
export function formatMonthYear(value: string | Date, locale: string) {
  if (isKurdish(locale)) {
    const { year, monthIndex } = baghdadParts(value);
    const month = KURDISH_MONTHS[locale][monthIndex];
    return locale === "ckb" ? `${month} ${year}` : `${month}a ${year}an`;
  }
  return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "Asia/Baghdad" }).format(
    typeof value === "string" ? new Date(value) : value,
  );
}
