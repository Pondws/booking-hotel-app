"use client";

import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { resetPasswordFormSchema, type ResetPasswordFormInput, type ResetPasswordInput } from "@booking/shared";
import { Button, buttonVariants } from "@booking/ui/components/button";
import { Input } from "@booking/ui/components/input";
import { Label } from "@booking/ui/components/label";
import { Link } from "@/i18n/navigation";
import { useFormErrors } from "@/lib/form-errors";
import { useResetPassword } from "../hooks";

type FormOutput = ResetPasswordInput & { confirmPassword: string };

/** `/reset-password?token=…` from the emailed link. Every device is signed out on success. */
export function ResetPasswordForm() {
  const t = useTranslations("auth.reset");
  const formErrors = useFormErrors();
  const token = useSearchParams().get("token") ?? "";
  const reset = useResetPassword();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ResetPasswordFormInput, unknown, FormOutput>({
    resolver: formErrors.resolver(zodResolver(resetPasswordFormSchema)),
    defaultValues: { token, password: "", confirmPassword: "" },
  });

  if (!token) return <InvalidLink />;

  if (reset.isSuccess) {
    return (
      <div role="status" className="space-y-4">
        <p className="text-sm">{t("done")}</p>
        <Link href="/login" className={buttonVariants({ className: "w-full" })}>
          {t("login")}
        </Link>
      </div>
    );
  }

  const tokenError = errors.token?.message;
  const formError =
    reset.isError && !errors.password && !errors.confirmPassword ? formErrors.message(reset.error) : null;

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={handleSubmit(({ token: value, password }) =>
        reset.mutate(
          { token: value, password },
          { onError: (error) => formErrors.applyFieldErrors(error, setError, ["password"]) },
        ),
      )}
    >
      <input type="hidden" {...register("token")} />
      <div className="space-y-2">
        <Label htmlFor="password">{t("newPassword")}</Label>
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          aria-invalid={!!errors.password}
          {...register("password", { onChange: () => reset.reset() })}
        />
        {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirmPassword">{t("confirmPassword")}</Label>
        <Input
          id="confirmPassword"
          type="password"
          autoComplete="new-password"
          aria-invalid={!!errors.confirmPassword}
          {...register("confirmPassword")}
        />
        {errors.confirmPassword && <p className="text-sm text-destructive">{errors.confirmPassword.message}</p>}
      </div>
      {(tokenError || formError) && (
        <div role="alert" className="space-y-1 text-sm text-destructive">
          <p>{tokenError ?? formError}</p>
          <Link href="/forgot-password" className="underline underline-offset-4">
            {t("newLink")}
          </Link>
        </div>
      )}
      <Button type="submit" className="w-full" disabled={reset.isPending}>
        {reset.isPending ? t("submitting") : t("submit")}
      </Button>
    </form>
  );
}

function InvalidLink() {
  const t = useTranslations("auth.reset");
  return (
    <div role="alert" className="space-y-4">
      <p className="text-sm">{t("invalid")}</p>
      <Link href="/forgot-password" className={buttonVariants({ variant: "outline", className: "w-full" })}>
        {t("newLink")}
      </Link>
    </div>
  );
}
