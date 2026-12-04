import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { CircleUserRound } from "lucide-react";
import { NavBar } from "@/components/NavBar";
import { PageHeader } from "@/components/PageHeader";
import { AccountClient } from "@/components/AccountClient";

export default function AccountPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Account");

  return (
    <>
      <NavBar locale={locale} />
      <main id="main-content">
        <PageHeader icon={CircleUserRound} title={t("title")} subtitle={t("subtitle")} />
        <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-8">
          <AccountClient locale={locale} />
        </div>
      </main>
    </>
  );
}
