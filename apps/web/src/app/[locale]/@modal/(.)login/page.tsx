import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { AuthModal } from "@/features/auth/components/auth-modal";
import { LoginForm } from "@/features/auth/components/login-form";

/** /login reached by a client navigation: the form in a dialog over the current page. */
export default function LoginModal() {
  const t = useTranslations("auth.login");
  return (
    <AuthModal title={t("title")} description={t("description")}>
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthModal>
  );
}
