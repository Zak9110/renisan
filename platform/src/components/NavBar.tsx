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
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header
        className={`nav-dark sticky top-0 z-40 border-b text-white transition-[background-color,box-shadow,border-color] duration-200 ${
          scrolled
            ? "border-white/10 bg-lapis-night/92 shadow-[0_10px_30px_-18px_rgb(0_0_0/0.8)] backdrop-blur-xl"
            : "border-transparent bg-lapis-night"
        }`}
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50 focus:rounded-xl focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          {t("skipToContent")}
        </a>
        <div className="mx-auto flex h-[4.25rem] max-w-6xl items-center justify-between gap-3 px-4">
          <Link href="/" className="group flex min-h-11 shrink-0 items-center gap-2.5" aria-label="Renisan">
            <LogoMark className="size-9 transition-transform duration-300 group-hover:-rotate-3" />
            <span className="flex flex-col leading-tight">
              <span className="text-lg font-extrabold tracking-tight text-white">Renisan</span>
              <span className="hidden whitespace-nowrap text-[11px] font-medium text-white/55 2xl:block">
                {t("brandTagline")}
              </span>
            </span>
          </Link>

          <nav aria-label={t("mainNav")} className="hidden items-center gap-1 lg:flex">
            {items.map(({ href, key, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                aria-current={isActive(pathname, href) ? "page" : undefined}
                className="relative inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-semibold text-white/70 transition-colors after:absolute after:inset-x-3 after:-bottom-[13px] after:h-0.5 after:rounded-full after:bg-gold-glaze after:opacity-0 after:transition-opacity hover:bg-white/8 hover:text-white aria-[current=page]:text-white aria-[current=page]:after:opacity-100"
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                {t(key)}
              </Link>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1">
            <Link
              href="/submit"
              aria-label={t("submit")}
              title={t("submit")}
              className="btn btn-ghost hidden size-10 px-0 lg:inline-flex 2xl:w-auto 2xl:px-3"
            >
              <PlusCircle className="size-4 shrink-0 text-gold-glaze" aria-hidden="true" />
              <span className="hidden whitespace-nowrap 2xl:inline">{t("submit")}</span>
            </Link>
            <ThemeToggle />
            <LanguageMenu current={locale} />
            <Link href="/account" className="btn btn-on-dark hidden whitespace-nowrap px-3.5 sm:inline-flex">
              <CircleUserRound className="size-4 shrink-0" aria-hidden="true" />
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
            className="animate-fade-up border-t border-white/10 bg-lapis-night px-4 pb-4 pt-3 lg:hidden"
          >
            <ul className="grid gap-1.5 sm:grid-cols-2">
              {[...items, { href: "/submit", key: "submit", icon: PlusCircle }].map(
                ({ href, key, icon: Icon }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={isActive(pathname, href) ? "page" : undefined}
                      onClick={() => setMenuOpen(false)}
                      className="flex min-h-12 items-center gap-3 rounded-xl px-3.5 text-base font-semibold text-white/85 hover:bg-white/8 aria-[current=page]:bg-white/10 aria-[current=page]:text-gold-glaze"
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
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-surface/90 pb-[env(safe-area-inset-bottom)] shadow-pop backdrop-blur-xl sm:hidden"
      >
        <ul className="grid grid-cols-5 px-1 py-1">
          {tabs.map(({ href, key, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className="flex min-h-13 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-semibold text-muted transition aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent"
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
