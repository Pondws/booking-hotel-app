import type { Metadata } from "next";
import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { RegisterForm } from "@/features/auth/components/register-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.login");
  return { title: `${t("register")} · Booking Hotel` };
}

/** Full page on a hard load; client navigations open @modal/(.)register. */
export default function RegisterPage() {
  const t = useTranslations("auth.register");
  return (
    <AuthShell title={t("title")} description={t("description")}>
      <Suspense>
        <RegisterForm />
      </Suspense>
    </AuthShell>
  );
}
