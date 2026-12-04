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

export function formatDate(value: string | Date, locale: string, style: "medium" | "long" = "medium") {
  return new Intl.DateTimeFormat(locale, { dateStyle: style, timeZone: "Asia/Baghdad" }).format(
    typeof value === "string" ? new Date(value) : value,
  );
}
