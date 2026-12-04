import { useLocale, useTranslations } from "next-intl";
import { Compass, GraduationCap, House, Sparkles } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { NavBar } from "@/components/NavBar";

export default function NotFound() {
  const t = useTranslations("NotFound");
  const locale = useLocale();
  return (
    <>
      <NavBar locale={locale} />
      <main id="main-content" className="hero-glow flex min-h-[70dvh] items-center justify-center px-4 py-16">
        <div className="flex max-w-md flex-col items-center gap-5 text-center">
          <span className="flex size-16 items-center justify-center rounded-3xl bg-accent-soft text-accent">
            <Compass className="size-8" aria-hidden="true" />
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight">{t("title")}</h1>
          <p className="text-muted">{t("body")}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Link href="/" className="btn btn-primary">
              <House className="size-4" aria-hidden="true" />
              {t("home")}
            </Link>
            <Link href="/opportunities" className="btn btn-secondary">
              <Sparkles className="size-4" aria-hidden="true" />
              {t("opportunities")}
            </Link>
            <Link href="/admissions" className="btn btn-secondary">
              <GraduationCap className="size-4" aria-hidden="true" />
              {t("admissions")}
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
