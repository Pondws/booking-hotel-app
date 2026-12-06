"use client";

import { useRouter } from "next/navigation";
import { useId, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  updateStaffSchema,
  type AdminStaff,
  type UpdateStaffData,
  type UpdateStaffInput,
} from "@booking/shared";
import { Card, CardContent, CardHeader, CardTitle } from "@booking/ui/components/card";
import { Input } from "@booking/ui/components/input";
import { Label } from "@booking/ui/components/label";
import { DetailsPanel } from "@/components/detail-tabs";
import { Field } from "@/components/form-field";
import { FormHeader } from "@/components/form-header";
import { applyServerFieldErrors } from "@/lib/form-errors";
import { thaiResolver } from "@/lib/messages-th";
import { useResetOnLeave } from "@/lib/use-reset-on-leave";
import { useUpdateStaff } from "../hooks";

const FIELDS = ["name", "phone"] as const;

const toValues = (staff: AdminStaff): UpdateStaffInput => ({ name: staff.name, phone: staff.phone ?? "" });

type StaffProfileFormProps = {
  staff: AdminStaff;
  heading: ReactNode;
  /** `DetailTabsList` for the header — the page wraps everything in `DetailTabs`. */
  tabs: ReactNode;
  /** More details-tab content after the form (cards with their own actions, so outside this `<form>`). */
  children?: ReactNode;
};

/** Name and phone (the email is the sign-in and stays fixed); saved from the page header, then back to the list. */
export function StaffProfileForm({ staff, heading, tabs, children }: StaffProfileFormProps) {
  const router = useRouter();
  const formId = useId();
  const update = useUpdateStaff(staff.id);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<UpdateStaffInput, unknown, UpdateStaffData>({
    resolver: thaiResolver(zodResolver(updateStaffSchema)),
    defaultValues: toValues(staff),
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
        tabs={tabs}
        heading={heading}
        backHref="/staff"
        isCreate={false}
        createLabel=""
        isDirty={isDirty}
        isPending={isSubmitting || update.isPending}
        isSuccess={update.isSuccess}
        error={update.error}
        hasFieldError={hasFieldError}
        onDiscard={() => reset()}
      />
      <DetailsPanel>
        <form
          id={formId}
          noValidate
          aria-label="ข้อมูลพนักงาน"
          onSubmit={handleSubmit((data) => {
            update.reset();
            update.mutate(data, {
              onSuccess: (saved) => {
                reset(toValues(saved));
                router.push("/staff");
              },
              onError: (err) => applyServerFieldErrors(err, setError, FIELDS),
            });
          })}
        >
          <Card>
            <CardHeader>
              <CardTitle>ข้อมูลพนักงาน</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field id="staff-name" label="ชื่อ" error={errors.name?.message}>
                <Input id="staff-name" aria-invalid={!!errors.name} {...register("name")} />
              </Field>
              <Field id="staff-phone" label="เบอร์โทร (ไม่บังคับ)" error={errors.phone?.message}>
                <Input id="staff-phone" type="tel" aria-invalid={!!errors.phone} {...register("phone")} />
              </Field>
              <div className="space-y-2">
                <Label htmlFor="staff-email">อีเมล (ใช้เข้าสู่ระบบ)</Label>
                <Input id="staff-email" value={staff.email} readOnly disabled />
              </div>
            </CardContent>
          </Card>
        </form>
        {children}
      </DetailsPanel>
    </>
  );
}
