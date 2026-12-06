"use client";

import { useEffect, useRef, type MouseEvent as ReactMouseEvent } from "react";
import { useTranslations } from "next-intl";
import { Check, ChevronDown, Languages } from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { locales, localeNames, dirOf } from "@/i18n/config";

/**
 * Click handler that switches locale but keeps the current query string (filters, averages).
 * The query is read at click time because the feed and checker update it with history.replaceState.
 * Modified clicks (new tab etc.) fall through to the plain link.
 */
function useKeepQuery(pathname: string) {
  const router = useRouter();
  return (locale: string) => (e: ReactMouseEvent<HTMLAnchorElement>) => {
    const search = window.location.search;
    if (!search || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    router.push(`${pathname}${search}`, { locale });
  };
}

const shortNames: Record<string, string> = { ar: "عربي", ckb: "سۆرانی", kmr: "Kurmancî", en: "EN" };

/** Compact header menu. Links keep the current page; next-intl's proxy stores the choice in a cookie. */
export function LanguageMenu({ current }: { current: string }) {
  const t = useTranslations("LanguageSwitcher");
  const pathname = usePathname();
  const keepQuery = useKeepQuery(pathname);
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) ref.current.open = false;
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);

  return (
    <details ref={ref} className="relative">
      <summary
        className="btn btn-ghost cursor-pointer list-none gap-1.5 px-3 [&::-webkit-details-marker]:hidden"
        aria-label={t("label")}
      >
        <Languages className="size-5" aria-hidden="true" />
        <span className="hidden text-sm sm:inline" lang={current}>
          {shortNames[current] ?? current}
        </span>
        <ChevronDown className="size-4 text-muted" aria-hidden="true" />
      </summary>
      <ul className="card absolute end-0 z-50 mt-2 w-52 p-1.5 text-text shadow-pop" role="list">
        {locales.map((l) => (
          <li key={l}>
            <Link
              href={pathname}
              locale={l}
              onClick={keepQuery(l)}
              lang={l}
              dir={dirOf(l)}
              aria-current={l === current ? "true" : undefined}
              className="flex min-h-11 items-center justify-between gap-2 rounded-lg px-3 text-sm hover:bg-surface-2 aria-[current=true]:font-semibold aria-[current=true]:text-accent"
            >
              {localeNames[l]}
              {l === current && <Check className="size-4" aria-hidden="true" />}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}

/** Full list for the footer: plain, always-visible links. */
export function LanguageSwitcher({ current }: { current: string }) {
  const t = useTranslations("LanguageSwitcher");
  const pathname = usePathname();
  const keepQuery = useKeepQuery(pathname);
  return (
    <nav aria-label={t("label")}>
      <ul className="flex flex-wrap gap-2">
        {locales.map((l) => (
          <li key={l}>
            <Link
              href={pathname}
              locale={l}
              onClick={keepQuery(l)}
              lang={l}
              dir={dirOf(l)}
              aria-current={l === current ? "true" : undefined}
              className="inline-flex min-h-11 items-center rounded-lg border border-border px-3 text-sm hover:border-accent aria-[current=true]:border-accent aria-[current=true]:bg-accent-soft aria-[current=true]:font-semibold aria-[current=true]:text-accent"
            >
              {localeNames[l]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
