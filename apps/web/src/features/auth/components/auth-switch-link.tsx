"use client";

import { useContext, type ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { AuthDialogContext, InAuthDialogContext, withNext, type AuthView } from "../auth-navigation";

const CLASS = "cursor-pointer text-foreground underline underline-offset-4";

/** "Sign up" / "Log in" under the forms: swaps the dialog's form, or the full page (keeping ?next). */
export function AuthSwitchLink({ to, target, children }: { to: AuthView; target: string; children: ReactNode }) {
  const inDialog = useContext(InAuthDialogContext);
  const dialog = useContext(AuthDialogContext);
  if (inDialog && dialog) {
    return (
      <button type="button" className={CLASS} onClick={() => dialog.open(to)}>
        {children}
      </button>
    );
  }
  return (
    <Link href={withNext(`/${to}`, target)} replace className={CLASS}>
      {children}
    </Link>
  );
}
