import type { Metadata } from "next";
import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { ChevronLeft } from "lucide-react";
import { Skeleton } from "@booking/ui/components/skeleton";
import { AccountSecurity } from "@/features/auth/components/account-security";
import { RequireAuth } from "@/features/auth/components/require-auth";
import { Link } from "@/i18n/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.security");
  return { title: `${t("metaTitle")} · Booking Hotel` };
}

export default function AccountSecurityPage() {
  const t = useTranslations("auth");
  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8">
      <div className="space-y-2">
        <Link
          href="/account"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft aria-hidden className="size-4" />
          {t("account.title")}
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">{t("security.title")}</h1>
      </div>
      <Suspense fallback={<FormsFallback />}>
        <RequireAuth>
          <AccountSecurity />
        </RequireAuth>
      </Suspense>
    </main>
  );
}

function FormsFallback() {
  const t = useTranslations("common.status");
  return (
    <div className="space-y-4" role="status" aria-busy="true" aria-label={t("loading")}>
      <Skeleton className="h-64 w-full" />
      <Skeleton className="h-72 w-full" />
    </div>
  );
}
