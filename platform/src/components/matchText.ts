import { pickText, type Locale } from "@/i18n/config";

interface ReasonLike {
  field: string;
  outcome: "pass" | "fail" | "unknown";
  code: string;
  explanation?: Record<string, string | undefined> | null;
}

interface CommonT {
  (key: string): string;
  has(key: string): boolean;
}

/** Human text for a match reason: the editor's explanation, else a translated field + outcome. Never a raw code. */
export function reasonText(r: ReasonLike, locale: Locale, tc: CommonT): string {
  const explained = pickText(r.explanation, locale);
  if (explained) return explained;
  if (tc.has(`reason_${r.code}`)) return tc(`reason_${r.code}`);
  const field = tc.has(`field_${r.field}`) ? tc(`field_${r.field}`) : r.field;
  return `${field}: ${tc(`outcome_${r.outcome}`)}`;
}

/** Translated label for a profile field the matcher could not check. */
export function fieldLabel(field: string, tc: CommonT): string {
  return tc.has(`field_${field}`) ? tc(`field_${field}`) : field;
}
