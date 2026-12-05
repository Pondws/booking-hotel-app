import type { Metadata } from "next";
import { Suspense } from "react";
import { LOGIN_COPY } from "@/features/auth/components/auth-copy";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { LoginForm } from "@/features/auth/components/login-form";

export const metadata: Metadata = { title: "เข้าสู่ระบบ · Booking Hotel" };

/** Full page on a hard load (e.g. the Google error redirect); client navigations open @modal/(.)login. */
export default function LoginPage() {
  return (
    <AuthShell {...LOGIN_COPY}>
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
