import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { pickText, type Locale } from "@/i18n/config";
import { NavBar } from "@/components/NavBar";
import { OpportunityDetailClient } from "@/components/OpportunityDetailClient";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db-singleton";
import { getOpportunityDetail } from "@/lib/opportunities/service";
import { regionName } from "@/lib/regions";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale, id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return {};
  const detail = await getOpportunityDetail(await getDb(), id, null);
  if (!detail) return {};
  const o = detail.opportunity;
  const title = pickText(o.title, locale as Locale);
  const description = pickText(o.summary, locale as Locale) || o.providerName;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      ...(o.imageUrl ? { images: [{ url: o.imageUrl }] } : {}),
    },
  };
}

export default async function OpportunityDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const db = await getDb();
  const user = await getCurrentSessionUser();
  const profile = user?.profile ? { ...user.profile, birthYear: user.birthYear } : null;
  const detail = await getOpportunityDetail(db, id, profile);
  if (!detail) notFound();

  const { opportunity, match, expired, similar } = detail;

  return (
    <>
      <NavBar locale={locale} />
      <main id="main-content" className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8">
        <OpportunityDetailClient
          locale={locale as Locale}
          countryLabels={opportunity.countries.map((c) => regionName(c, locale))}
          opportunity={{
            ...opportunity,
            deadline: opportunity.deadline?.toISOString() ?? null,
            verifiedAt: opportunity.verifiedAt?.toISOString() ?? null,
            lastCheckedAt: opportunity.lastCheckedAt?.toISOString() ?? null,
          }}
          match={match}
          expired={expired}
          similar={similar.map((s) => ({
            id: s.id,
            type: s.type,
            title: s.title,
            providerName: s.providerName,
            imageUrl: s.imageUrl ?? null,
            deadline: s.deadline?.toISOString() ?? null,
            deadlineStatus: s.deadlineStatus ?? null,
            rolling: s.rolling,
          }))}
        />
      </main>
    </>
  );
}
