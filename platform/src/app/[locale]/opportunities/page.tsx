import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import type { Locale } from "@/i18n/config";
import { Sparkles } from "lucide-react";
import { NavBar } from "@/components/NavBar";
import { PageHeader } from "@/components/PageHeader";
import { OpportunitiesFeedClient } from "@/components/OpportunitiesFeedClient";
import { SponsoredBanner } from "@/components/SponsoredBanner";

export default function OpportunitiesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Opportunities");

  return (
    <>
      <NavBar locale={locale} />
      <main id="main-content">
        <PageHeader icon={Sparkles} title={t("title")} subtitle={t("subtitle")} />
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8">
          <Suspense>
            <OpportunitiesFeedClient locale={locale as Locale} />
          </Suspense>
          <SponsoredBanner locale={locale as Locale} slot="opportunities_banner" />
        </div>
      </main>
    </>
  );
}
