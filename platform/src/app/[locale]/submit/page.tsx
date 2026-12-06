import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { PlusCircle } from "lucide-react";
import { NavBar } from "@/components/NavBar";
import { PageHeader } from "@/components/PageHeader";
import { SubmitOpportunityClient } from "@/components/SubmitOpportunityClient";

export default function SubmitPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Submit");

  return (
    <>
      <NavBar locale={locale} />
      <main id="main-content">
        <PageHeader icon={PlusCircle} title={t("title")} subtitle={t("subtitle")} />
        <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8">
          <SubmitOpportunityClient locale={locale as "ar" | "ckb" | "kmr" | "en"} />
        </div>
      </main>
    </>
  );
}
