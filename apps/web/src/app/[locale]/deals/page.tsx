import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { DealList } from "@/features/deals/components/deal-list";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("explore.pages.deals");
  return { title: `${t("title")} · Booking Hotel` };
}

export default function DealsPage() {
  const t = useTranslations("explore.pages.deals");
  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("intro")}</p>
      </div>
      <DealList />
    </main>
  );
}
