import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { AuthModal } from "@/features/auth/components/auth-modal";
import { RegisterForm } from "@/features/auth/components/register-form";

/** /register reached by a client navigation: the form in a dialog over the current page. */
export default function RegisterModal() {
  const t = useTranslations("auth.register");
  return (
    <AuthModal title={t("title")} description={t("description")}>
      <Suspense>
        <RegisterForm />
      </Suspense>
    </AuthModal>
  );
}
