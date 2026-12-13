"use client";

import { useId, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  updateProfileSchema,
  type PublicUser,
  type UpdateProfileData,
  type UpdateProfileInput,
} from "@booking/shared";
import { Card, CardContent, CardHeader, CardTitle } from "@booking/ui/components/card";
import { Input } from "@booking/ui/components/input";
import { Label } from "@booking/ui/components/label";
import { Field } from "@/components/form-field";
import { FormHeader } from "@/components/form-header";
import { applyServerFieldErrors } from "@/lib/form-errors";
import { thaiResolver } from "@/lib/messages-th";
import { useResetOnLeave } from "@/lib/use-reset-on-leave";
import { useUpdateProfile } from "../hooks";

const FIELDS = ["name", "phone"] as const;

const toValues = (user: PublicUser): UpdateProfileInput => ({ name: user.name, phone: user.phone ?? "" });

type ProfileFormProps = {
  user: PublicUser;
  heading: ReactNode;
  /** Header actions before Save (e.g. the change-password dialog trigger). */
  actions?: ReactNode;
};

/**
 * The signed-in user's own name + phone, saved from the page header (no save button in the card);
 * saving updates `me` (sidebar name) in place and stays on the page.
 */
export function ProfileForm({ user, heading, actions }: ProfileFormProps) {
  const formId = useId();
  const update = useUpdateProfile();
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<UpdateProfileInput, unknown, UpdateProfileData>({
    resolver: thaiResolver(zodResolver(updateProfileSchema)),
    defaultValues: toValues(user),
  });
  const hasFieldError = FIELDS.some((f) => errors[f]?.type === "server");
  // Coming back later (the page stays mounted) shows a fresh form, not the last edits / "saved"
  useResetOnLeave(() => {
    reset();
    update.reset();
  });

  return (
    <>
      <FormHeader
        formId={formId}
        heading={heading}
        actions={actions}
        savedMessage="บันทึกแล้ว"
        isCreate={false}
        createLabel=""
        isDirty={isDirty}
        isPending={isSubmitting || update.isPending}
        // editing again after a save re-enables Save
        isSuccess={update.isSuccess && !isDirty}
        error={update.error}
        hasFieldError={hasFieldError}
        onDiscard={() => reset()}
      />
      <form
        id={formId}
        noValidate
        aria-label="ข้อมูลส่วนตัว"
        onSubmit={handleSubmit((data) => {
          update.reset();
          update.mutate(data, {
            onSuccess: (saved) => reset(toValues(saved)),
            onError: (err) => applyServerFieldErrors(err, setError, FIELDS),
          });
        })}
      >
        <Card>
          <CardHeader>
            <CardTitle>ข้อมูลส่วนตัว</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field id="profile-name" label="ชื่อ" error={errors.name?.message}>
              <Input id="profile-name" autoComplete="name" aria-invalid={!!errors.name} {...register("name")} />
            </Field>
            <Field id="profile-phone" label="เบอร์โทร (ไม่บังคับ)" error={errors.phone?.message}>
              <Input
                id="profile-phone"
                type="tel"
                autoComplete="tel"
                aria-invalid={!!errors.phone}
                {...register("phone")}
              />
            </Field>
            <div className="space-y-2">
              <Label htmlFor="profile-email">อีเมล (ใช้เข้าสู่ระบบ)</Label>
              <Input id="profile-email" value={user.email} readOnly disabled />
            </div>
          </CardContent>
        </Card>
      </form>
    </>
  );
}
