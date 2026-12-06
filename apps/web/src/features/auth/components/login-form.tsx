"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import type { z } from "zod";
import { loginSchema, safeNextPath } from "@booking/shared";
import { Button } from "@booking/ui/components/button";
import { Input } from "@booking/ui/components/input";
import { Label } from "@booking/ui/components/label";
import { Link } from "@/i18n/navigation";
import { useFormErrors } from "@/lib/form-errors";
import { useLeaveAuth, withNext } from "../auth-navigation";
import { useLogin, useMe } from "../hooks";
import { GoogleLoginButton, useGoogleLoginErrorMessage } from "./google-login-button";

type FormInput = z.input<typeof loginSchema>;
type FormOutput = z.output<typeof loginSchema>;

export function LoginForm() {
  const t = useTranslations("auth");
  const formErrors = useFormErrors();
  const leave = useLeaveAuth();
  const searchParams = useSearchParams();
  const target = safeNextPath(searchParams.get("next"));
  const googleError = useGoogleLoginErrorMessage(searchParams.get("oauth_error"));
  const { data: me } = useMe();
  const login = useLogin();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({ resolver: formErrors.resolver(zodResolver(loginSchema)) });

  // Signed in (already, or just now): leave the login page / dialog (once)
  const left = useRef(false);
  useEffect(() => {
    if (!me || left.current) return;
    left.current = true;
    leave(target);
  }, [me, leave, target]);

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    login.mutate(values, {
      onError: (error) => {
        if (!formErrors.applyFieldErrors(error, setError, ["email", "password"])) {
          setFormError(formErrors.message(error));
        }
      },
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="email">{t("fields.email")}</Label>
        <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...register("email")} />
        {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="password">{t("fields.password")}</Label>
          <Link href="/forgot-password" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
            {t("login.forgot")}
          </Link>
        </div>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          aria-invalid={!!errors.password}
          {...register("password")}
        />
        {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
      </div>
      {(formError ?? googleError) && (
        <p role="alert" className="text-sm text-destructive">
          {formError ?? googleError}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={login.isPending}>
        {login.isPending ? t("login.submitting") : t("login.submit")}
      </Button>
      <GoogleLoginButton next={target} />
      <p className="text-center text-sm text-muted-foreground">
        {t("login.noAccount")}{" "}
        <Link href={withNext("/register", target)} replace className="text-foreground underline underline-offset-4">
          {t("login.register")}
        </Link>
      </p>
    </form>
  );
}
