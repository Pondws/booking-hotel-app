"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import type { z } from "zod";
import { registerSchema, safeNextPath } from "@booking/shared";
import { Button } from "@booking/ui/components/button";
import { Input } from "@booking/ui/components/input";
import { Label } from "@booking/ui/components/label";
import { Link } from "@/i18n/navigation";
import { useFormErrors } from "@/lib/form-errors";
import { useLeaveAuth, withNext } from "../auth-navigation";
import { useMe, useRegister } from "../hooks";
import { GoogleLoginButton } from "./google-login-button";

type FormInput = z.input<typeof registerSchema>;
type FormOutput = z.output<typeof registerSchema>;

export function RegisterForm() {
  const t = useTranslations("auth");
  const formErrors = useFormErrors();
  const leave = useLeaveAuth();
  const target = safeNextPath(useSearchParams().get("next"));
  const { data: me } = useMe();
  const registerUser = useRegister();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({ resolver: formErrors.resolver(zodResolver(registerSchema)) });

  // Signed in (already, or just now): leave the register page / dialog (once)
  const left = useRef(false);
  useEffect(() => {
    if (!me || left.current) return;
    left.current = true;
    leave(target);
  }, [me, leave, target]);

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    registerUser.mutate(values, {
      onError: (error) => {
        if (!formErrors.applyFieldErrors(error, setError, ["name", "email", "password"])) {
          setFormError(formErrors.message(error));
        }
      },
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">{t("fields.fullName")}</Label>
        <Input id="name" autoComplete="name" aria-invalid={!!errors.name} {...register("name")} />
        {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">{t("fields.email")}</Label>
        <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...register("email")} />
        {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">{t("fields.password")}</Label>
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          aria-invalid={!!errors.password}
          {...register("password")}
        />
        {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
      </div>
      {formError && (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={registerUser.isPending}>
        {registerUser.isPending ? t("register.submitting") : t("register.submit")}
      </Button>
      <GoogleLoginButton next={target} />
      <p className="text-center text-sm text-muted-foreground">
        {t("register.haveAccount")}{" "}
        <Link href={withNext("/login", target)} replace className="text-foreground underline underline-offset-4">
          {t("register.login")}
        </Link>
      </p>
    </form>
  );
}
