"use client";

import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { changePasswordFormSchema, type ChangePasswordFormInput } from "@booking/shared";
import { Button } from "@booking/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@booking/ui/components/dialog";
import { Input } from "@booking/ui/components/input";
import { KeyRound } from "lucide-react";
import { Field } from "@/components/form-field";
import { applyServerFieldErrors, formErrorMessage } from "@/lib/form-errors";
import { thaiResolver } from "@/lib/messages-th";
import { useChangePassword } from "../hooks";

type FormOutput = z.output<typeof changePasswordFormSchema>;

const EMPTY: ChangePasswordFormInput = { currentPassword: "", newPassword: "", confirmPassword: "" };

const FIELDS = [
  { name: "currentPassword", label: "รหัสผ่านปัจจุบัน", autoComplete: "current-password" },
  { name: "newPassword", label: "รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)", autoComplete: "new-password" },
  { name: "confirmPassword", label: "ยืนยันรหัสผ่านใหม่", autoComplete: "new-password" },
] as const;

/** Page-header button → dialog. On success the dialog says so and offers only "ปิด". */
export function ChangePasswordDialog() {
  const formId = useId();
  const [open, setOpen] = useState(false);
  const change = useChangePassword();
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordFormInput, unknown, FormOutput>({
    resolver: thaiResolver(zodResolver(changePasswordFormSchema)),
    defaultValues: EMPTY,
  });
  const formError =
    change.isError && !Object.keys(errors).length ? formErrorMessage(change.error) : undefined;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (change.isPending) return;
        if (next) {
          change.reset();
          reset(EMPTY);
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="outline">
          <KeyRound className="size-4" aria-hidden />
          เปลี่ยนรหัสผ่าน
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>เปลี่ยนรหัสผ่าน</DialogTitle>
          <DialogDescription>หลังเปลี่ยนแล้ว อุปกรณ์อื่นที่เข้าสู่ระบบอยู่จะถูกออกจากระบบทั้งหมด</DialogDescription>
        </DialogHeader>
        {change.isSuccess ? (
          <p role="status" className="text-sm">
            เปลี่ยนรหัสผ่านแล้ว
          </p>
        ) : (
          <form
            id={formId}
            noValidate
            aria-label="เปลี่ยนรหัสผ่าน"
            className="space-y-4"
            onSubmit={handleSubmit(({ currentPassword, newPassword }) => {
              change.reset();
              change.mutate(
                { currentPassword, newPassword },
                {
                  onSuccess: () => reset(EMPTY),
                  onError: (err) => applyServerFieldErrors(err, setError, ["currentPassword", "newPassword"]),
                },
              );
            })}
          >
            {FIELDS.map(({ name, label, autoComplete }) => (
              <Field key={name} id={`password-${name}`} label={label} error={errors[name]?.message}>
                <Input
                  id={`password-${name}`}
                  type="password"
                  autoComplete={autoComplete}
                  aria-invalid={!!errors[name]}
                  {...register(name)}
                />
              </Field>
            ))}
            {formError && (
              <p role="alert" className="text-sm font-medium text-destructive">
                {formError}
              </p>
            )}
          </form>
        )}
        <DialogFooter>
          {change.isSuccess ? (
            <Button type="button" onClick={() => setOpen(false)}>
              ปิด
            </Button>
          ) : (
            <>
              <Button type="button" variant="ghost" disabled={change.isPending} onClick={() => setOpen(false)}>
                ยกเลิก
              </Button>
              <Button type="submit" form={formId} disabled={change.isPending}>
                {change.isPending ? "กำลังเปลี่ยน…" : "เปลี่ยนรหัสผ่าน"}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
