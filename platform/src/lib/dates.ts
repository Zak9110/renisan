// Pure date helpers, safe for client and server components.

/** Whole days from now until the deadline (0 = closes today), or null when there is no date. */
export function daysUntil(deadline: string | Date | null | undefined, now: Date = new Date()): number | null {
  if (!deadline) return null;
  const d = typeof deadline === "string" ? new Date(deadline) : deadline;
  return Math.max(0, Math.ceil((d.getTime() - now.getTime()) / 86_400_000));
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
