import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { AccountDetails } from "@/features/auth/components/account-details";
import { RequireAuth } from "@/features/auth/components/require-auth";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.account");
  return { title: `${t("title")} · Booking Hotel` };
}

export default function AccountPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <Suspense>
        <RequireAuth>
          <AccountDetails />
        </RequireAuth>
      </Suspense>
    </main>
  );
}
