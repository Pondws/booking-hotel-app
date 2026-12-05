import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.forgot");
  return { title: `${t("title")} · Booking Hotel` };
}

export default function ForgotPasswordPage() {
  const t = useTranslations("auth.forgot");
  return (
    <AuthShell title={t("title")} description={t("description")}>
      <ForgotPasswordForm />
    </AuthShell>
  );
}
