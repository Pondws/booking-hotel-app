import type { Metadata } from "next";
import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { POINTS_MAX_SHARE, POINTS_MIN_REDEEM } from "@booking/shared";
import { Skeleton } from "@booking/ui/components/skeleton";
import { RequireAuth } from "@/features/auth/components/require-auth";
import { RewardsStatus, RewardsTiers } from "@/features/rewards/components/rewards-view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("explore.pages.rewards");
  return { title: `${t("title")} · Booking Hotel` };
}

export default function RewardsPage() {
  const t = useTranslations("explore.pages.rewards");
  return (
    <main className="mx-auto w-full max-w-4xl space-y-10 px-4 py-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("intro")}</p>
      </div>
      <Suspense fallback={<Skeleton className="h-40 w-full rounded-xl" />}>
        <RequireAuth>
          <RewardsStatus />
        </RequireAuth>
      </Suspense>
      <section aria-labelledby="how-heading" className="space-y-4">
        <h2 id="how-heading" className="text-lg font-semibold">
          {t("how")}
        </h2>
        <RewardsTiers />
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          <li>{t("rule1")}</li>
          <li>{t("rule2")}</li>
          <li>{t("rule3", { min: POINTS_MIN_REDEEM, max: POINTS_MAX_SHARE * 100 })}</li>
          <li>{t("rule4")}</li>
        </ul>
      </section>
    </main>
  );
}
