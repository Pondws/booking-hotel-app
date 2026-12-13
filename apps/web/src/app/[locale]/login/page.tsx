import type { Metadata } from "next";
import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { LoginForm } from "@/features/auth/components/login-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.login");
  return { title: `${t("title")} · Booking Hotel` };
}

/** Full page: RequireAuth (?next), the Google error redirect, password-reset links. The header opens a dialog instead. */
export default function LoginPage() {
  const t = useTranslations("auth.login");
  return (
    <AuthShell title={t("title")} description={t("description")}>
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
