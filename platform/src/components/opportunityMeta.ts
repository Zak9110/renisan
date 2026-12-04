import {
  Award,
  Briefcase,
  GraduationCap,
  Medal,
  Plane,
  Presentation,
  Trophy,
  type LucideIcon,
} from "lucide-react";

export const OPPORTUNITY_TYPES = [
  "scholarship",
  "exchange",
  "fellowship",
  "internship",
  "competition",
  "training",
  "job",
] as const;

export const typeIcon: Record<string, LucideIcon> = {
  scholarship: GraduationCap,
  exchange: Plane,
  fellowship: Medal,
  internship: Briefcase,
  competition: Trophy,
  training: Presentation,
  job: Award,
};

/** Tile colors per type, so the feed is scannable at a glance. */
export const typeTone: Record<string, string> = {
  scholarship: "bg-accent-soft text-accent",
  exchange: "bg-gold-soft text-gold",
  fellowship: "bg-success-soft text-success",
  internship: "bg-warning-soft text-warning",
  competition: "bg-danger-soft text-danger",
  training: "bg-surface-2 text-text",
  job: "bg-surface-2 text-text",
};
