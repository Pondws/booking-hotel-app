import type { Metadata } from "next";
import { Suspense } from "react";
import { REGISTER_COPY } from "@/features/auth/components/auth-copy";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { RegisterForm } from "@/features/auth/components/register-form";

export const metadata: Metadata = { title: "สมัครสมาชิก · Booking Hotel" };

/** Full page on a hard load; client navigations open @modal/(.)register. */
export default function RegisterPage() {
  return (
    <AuthShell {...REGISTER_COPY}>
      <Suspense>
        <RegisterForm />
      </Suspense>
    </AuthShell>
  );
}
