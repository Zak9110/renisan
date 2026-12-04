import { Suspense, use } from "react";
import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { GraduationCap } from "lucide-react";
import { NavBar } from "@/components/NavBar";
import { PageHeader } from "@/components/PageHeader";
import { AdmissionsCheckerClient } from "@/components/AdmissionsCheckerClient";

export default function AdmissionsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Admissions");

  return (
    <>
      <NavBar locale={locale} />
      <main id="main-content">
        <PageHeader icon={GraduationCap} title={t("title")} subtitle={t("subtitle")} />
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8">
          <Suspense>
            <AdmissionsCheckerClient locale={locale as Locale} />
          </Suspense>
        </div>
      </main>
    </>
  );
}
