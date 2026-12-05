import { Suspense } from "react";
import { REGISTER_COPY } from "@/features/auth/components/auth-copy";
import { AuthModal } from "@/features/auth/components/auth-modal";
import { RegisterForm } from "@/features/auth/components/register-form";

/** /register reached by a client navigation: the form in a dialog over the current page. */
export default function RegisterModal() {
  return (
    <AuthModal {...REGISTER_COPY}>
      <Suspense>
        <RegisterForm />
      </Suspense>
    </AuthModal>
  );
}
