import { Suspense } from "react";
import { LOGIN_COPY } from "@/features/auth/components/auth-copy";
import { AuthModal } from "@/features/auth/components/auth-modal";
import { LoginForm } from "@/features/auth/components/login-form";

/** /login reached by a client navigation: the form in a dialog over the current page. */
export default function LoginModal() {
  return (
    <AuthModal {...LOGIN_COPY}>
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthModal>
  );
}
