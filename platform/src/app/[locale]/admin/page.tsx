import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import type { Locale } from "@/i18n/config";
import { ShieldCheck } from "lucide-react";
import { NavBar } from "@/components/NavBar";
import { PageHeader } from "@/components/PageHeader";
import { AdminConsoleClient } from "@/components/AdminConsoleClient";

export default function AdminPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Admin");

  return (
    <>
      <NavBar locale={locale} />
      <main id="main-content">
        <PageHeader icon={ShieldCheck} title={t("title")} subtitle={t("subtitle")} />
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8">
          <AdminConsoleClient locale={locale as Locale} />
        </div>
      </main>
    </>
  );
}
