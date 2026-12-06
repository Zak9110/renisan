import { useTranslations } from "next-intl";
import { CalendarClock, Infinity as InfinityIcon } from "lucide-react";
import { daysUntil, deadlineUrgency } from "@/lib/dates";

const tone = {
  urgent: "bg-danger-soft text-danger",
  soon: "bg-warning-soft text-warning",
  later: "bg-accent-soft text-accent",
  none: "bg-surface-2 text-muted",
} as const;

const glassTone = {
  urgent: "bg-rose-600/85 text-white border border-white/25 backdrop-blur-md",
  soon: "bg-amber-600/85 text-white border border-white/25 backdrop-blur-md",
  later: "glass-pill",
  none: "glass-pill",
} as const;

/** "12 days left" / "Closes today" / "Rolling" with a color that rises with urgency. */
export function DeadlineChip({
  deadline,
  rolling,
  estimated = false,
  glass = false,
}: {
  deadline: string | null | undefined;
  rolling: boolean;
  estimated?: boolean;
  glass?: boolean;
}) {
  const t = useTranslations("Common");
  if (rolling) {
    return (
      <span className={`chip ${glass ? glassTone.none : tone.none}`}>
        <InfinityIcon className="size-3.5" aria-hidden="true" />
        {t("rolling")}
      </span>
    );
  }
  const days = daysUntil(deadline);
  // Past deadlines (including stale estimates) get no countdown.
  if (days == null || days < 0) return null;
  const urgency = estimated ? "none" : deadlineUrgency(days);
  return (
    <span className={`chip ${glass ? glassTone[urgency] : tone[urgency]}`}>
      <CalendarClock className="size-3.5" aria-hidden="true" />
      {estimated ? t("estimated") + " · " : ""}
      {days === 0 ? t("closesToday") : t("daysLeft", { count: days })}
    </span>
  );
}
