import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import type { Locale } from "@/i18n/config";
import { Sparkles } from "lucide-react";
import { NavBar } from "@/components/NavBar";
import { PageHeader } from "@/components/PageHeader";
import { OpportunitiesFeedClient } from "@/components/OpportunitiesFeedClient";
import { SponsoredBanner } from "@/components/SponsoredBanner";

function toQueryString(sp: Record<string, string | string[] | undefined>) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (typeof v === "string") params.set(k, v);
    else if (Array.isArray(v) && v[0] != null) params.set(k, v[0]);
  }
  return params.toString();
}

export default function OpportunitiesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = use(params);
  const initialQuery = toQueryString(use(searchParams));
  setRequestLocale(locale);
  const t = useTranslations("Opportunities");

  return (
    <>
      <NavBar locale={locale} />
      <main id="main-content">
        <PageHeader icon={Sparkles} title={t("title")} subtitle={t("subtitle")} />
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8">
          <OpportunitiesFeedClient locale={locale as Locale} initialQuery={initialQuery} />
          <SponsoredBanner locale={locale as Locale} slot="opportunities_banner" />
        </div>
      </main>
    </>
  );
}
