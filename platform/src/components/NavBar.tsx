"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  BookOpen,
  CircleUserRound,
  GraduationCap,
  House,
  ListChecks,
  Menu,
  MessagesSquare,
  PlusCircle,
  Sparkles,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { phase2Enabled } from "@/lib/features";
import { LanguageMenu } from "./LanguageSwitcher";
import { LogoMark } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

interface NavItem {
  href: string;
  key: string;
  icon: LucideIcon;
}

const primary: NavItem[] = [
  { href: "/opportunities", key: "opportunities", icon: Sparkles },
  { href: "/admissions", key: "admissions", icon: GraduationCap },
  { href: "/lists", key: "lists", icon: ListChecks },
  { href: "/guides", key: "guides", icon: BookOpen },
];
const phase2: NavItem[] = [
  { href: "/helpers", key: "helpers", icon: Users },
  { href: "/community", key: "community", icon: MessagesSquare },
];
/** Bottom tab bar on phones: the five things students open most. */
const tabs: NavItem[] = [
  { href: "/", key: "home", icon: House },
  { href: "/opportunities", key: "opportunities", icon: Sparkles },
  { href: "/admissions", key: "admissions", icon: GraduationCap },
  { href: "/lists", key: "tabLists", icon: ListChecks },
  { href: "/account", key: "account", icon: CircleUserRound },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function NavBar({ locale }: { locale: string }) {
  const t = useTranslations("Nav");
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const items = phase2Enabled ? [...primary, ...phase2] : primary;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header
        className={`sticky top-0 z-40 border-b bg-bg/85 backdrop-blur-md transition-colors ${
          scrolled ? "border-border" : "border-transparent"
        }`}
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
        >
          {t("skipToContent")}
        </a>
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <Link href="/" className="flex min-h-11 items-center gap-2.5" aria-label="Renisan">
            <LogoMark className="size-9" />
            <span className="flex flex-col leading-tight">
              <span className="text-lg font-extrabold tracking-tight">Renisan</span>
              <span className="hidden whitespace-nowrap text-[11px] text-muted sm:block">
                {t("brandTagline")}
              </span>
            </span>
          </Link>

          <nav aria-label={t("mainNav")} className="hidden items-center gap-0.5 lg:flex">
            {items.map(({ href, key, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                aria-current={isActive(pathname, href) ? "page" : undefined}
                className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm font-medium text-muted transition-colors hover:bg-surface-2 hover:text-text aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent"
              >
                <Icon className="size-4" aria-hidden="true" />
                {t(key)}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1">
            <Link href="/submit" className="btn btn-ghost hidden px-3 xl:inline-flex">
              <PlusCircle className="size-4" aria-hidden="true" />
              {t("submit")}
            </Link>
            <ThemeToggle />
            <LanguageMenu current={locale} />
            <Link href="/account" className="btn btn-primary hidden sm:inline-flex">
              <CircleUserRound className="size-4" aria-hidden="true" />
              {t("account")}
            </Link>
            <button
              type="button"
              className="btn btn-ghost size-11 px-0 lg:hidden"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? t("closeMenu") : t("menu")}
              onClick={() => setMenuOpen((o) => !o)}
            >
              {menuOpen ? (
                <X className="size-5" aria-hidden="true" />
              ) : (
                <Menu className="size-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav
            id="mobile-menu"
            aria-label={t("mainNav")}
            className="animate-fade-up border-t border-border bg-bg px-4 pb-4 pt-2 lg:hidden"
          >
            <ul className="grid gap-1 sm:grid-cols-2">
              {[...items, { href: "/submit", key: "submit", icon: PlusCircle }].map(
                ({ href, key, icon: Icon }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={isActive(pathname, href) ? "page" : undefined}
                      onClick={() => setMenuOpen(false)}
                      className="flex min-h-12 items-center gap-3 rounded-xl px-3 text-base font-medium hover:bg-surface-2 aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent"
                    >
                      <Icon className="size-5" aria-hidden="true" />
                      {t(key)}
                    </Link>
                  </li>
                ),
              )}
            </ul>
          </nav>
        )}
      </header>

      <nav
        aria-label={t("tabBar")}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden"
      >
        <ul className="grid grid-cols-5">
          {tabs.map(({ href, key, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted aria-[current=page]:text-accent"
                >
                  <Icon className="size-5" aria-hidden="true" strokeWidth={active ? 2.4 : 1.8} />
                  <span className="max-w-full truncate px-1">{t(key)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
