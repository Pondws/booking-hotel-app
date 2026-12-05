import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { HelpCenter } from "@/features/help/components/help-center";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("explore.pages.help");
  return { title: `${t("title")} · Booking Hotel` };
}

export default function HelpPage() {
  const t = useTranslations("explore.pages.help");
  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("intro")}</p>
      </div>
      <HelpCenter />
    </main>
  );
}
