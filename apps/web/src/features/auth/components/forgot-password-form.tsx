"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import {
  PASSWORD_RESET_MINUTES,
  forgotPasswordSchema,
  type ForgotPasswordData,
  type ForgotPasswordInput,
} from "@booking/shared";
import { Button } from "@booking/ui/components/button";
import { Input } from "@booking/ui/components/input";
import { Label } from "@booking/ui/components/label";
import { Link } from "@/i18n/navigation";
import { useFormErrors } from "@/lib/form-errors";
import { useForgotPassword } from "../hooks";

/** Asks for a reset link. The API answers the same for any email, so the success copy never confirms an account. */
export function ForgotPasswordForm() {
  const t = useTranslations("auth.forgot");
  const formErrors = useFormErrors();
  const forgot = useForgotPassword();
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<ForgotPasswordInput, unknown, ForgotPasswordData>({
    resolver: formErrors.resolver(zodResolver(forgotPasswordSchema)),
  });

  if (forgot.isSuccess) {
    return (
      <div role="status" className="space-y-4">
        <p className="text-sm">
          {t("sentBefore")} <span className="font-medium">{getValues("email")}</span>{" "}
          {t("sentAfter", { minutes: PASSWORD_RESET_MINUTES })}
        </p>
        <p className="text-sm text-muted-foreground">{t("noEmail")}</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => forgot.reset()}>
            {t("again")}
          </Button>
          <Button asChild variant="ghost">
            <Link href="/login">{t("backToLogin")}</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form noValidate className="space-y-4" onSubmit={handleSubmit((values) => forgot.mutate(values))}>
      <div className="space-y-2">
        <Label htmlFor="email">{t("email")}</Label>
        <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...register("email")} />
        {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
      </div>
      {forgot.isError && (
        <p role="alert" className="text-sm text-destructive">
          {formErrors.message(forgot.error)}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={forgot.isPending}>
        {forgot.isPending ? t("submitting") : t("submit")}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        {t("remembered")}{" "}
        <Link href="/login" className="text-foreground underline underline-offset-4">
          {t("login")}
        </Link>
      </p>
    </form>
  );
}
