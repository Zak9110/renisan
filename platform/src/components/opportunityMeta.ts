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

/** Soft pill colors per type. */
export const typeTone: Record<string, string> = {
  scholarship: "bg-accent-soft text-accent",
  exchange: "bg-sky-soft text-sky",
  fellowship: "bg-violet-soft text-violet",
  internship: "bg-gold-soft text-gold",
  competition: "bg-rose-soft text-rose",
  training: "bg-success-soft text-success",
  job: "bg-surface-2 text-text",
};

/** Flat glazed tile colors for type icons (soft ground, strong ink). */
export const typeOrbGradient: Record<string, string> = {
  scholarship: "bg-accent-soft text-accent",
  exchange: "bg-sky-soft text-sky",
  fellowship: "bg-violet-soft text-violet",
  internship: "bg-gold-soft text-gold",
  competition: "bg-rose-soft text-rose",
  training: "bg-success-soft text-success",
  job: "bg-surface-2 text-text",
};

/** Atmospheric backdrop gradients shown behind cover artwork while images stream in. */
export const typeGradient: Record<string, string> = {
  scholarship: "from-lapis-deep to-lapis-glaze/70",
  exchange: "from-lapis-deep to-sky/50",
  fellowship: "from-lapis-night to-violet/50",
  internship: "from-lapis-deep to-gold-glaze/40",
  competition: "from-lapis-night to-rose/40",
  training: "from-lapis-deep to-turquoise-glaze/50",
  job: "from-lapis-night to-lapis-glaze/60",
};
