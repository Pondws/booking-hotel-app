"use client";

import { useRouter } from "next/navigation";
import { useId, type ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  createAmenitySchema,
  type AdminAmenity,
  type CreateAmenityData,
  type CreateAmenityInput,
} from "@booking/shared";
import { Card, CardContent, CardHeader, CardTitle } from "@booking/ui/components/card";
import { Input } from "@booking/ui/components/input";
import { SelectField } from "@booking/ui/components/select-field";
import { DetailsPanel } from "@/components/detail-tabs";
import { Field } from "@/components/form-field";
import { FormHeader } from "@/components/form-header";
import { applyServerFieldErrors } from "@/lib/form-errors";
import { thaiResolver } from "@/lib/messages-th";
import { useResetOnLeave } from "@/lib/use-reset-on-leave";
import { useCreateAmenity, useUpdateAmenity } from "../hooks";
import { SCOPE_LABEL } from "./scope-label";

const FIELDS = ["code", "name", "scope"] as const;

const SCOPE_OPTIONS = [
  { value: "HOTEL", label: SCOPE_LABEL.HOTEL },
  { value: "ROOM", label: SCOPE_LABEL.ROOM },
] as const;

const toValues = (a: AdminAmenity): CreateAmenityInput => ({ code: a.code, name: a.name, scope: a.scope });

type AmenityFormProps = {
  /** Edit this amenity (scope stays fixed); without it the form creates one. Either way a save returns to the list. */
  amenity?: AdminAmenity;
  /** Left side of the header (page title…). */
  heading: ReactNode;
  /** Extra header actions (e.g. Delete). */
  actions?: ReactNode;
  /** `DetailTabsList` for the header — the page wraps everything in `DetailTabs`. Create mode has none. */
  tabs?: ReactNode;
};

export function AmenityForm({ amenity, heading, actions, tabs }: AmenityFormProps) {
  const router = useRouter();
  const formId = useId();
  const create = useCreateAmenity();
  const update = useUpdateAmenity(amenity?.id ?? "");
  const isCreate = amenity === undefined;
  const mutation = isCreate ? create : update;
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<CreateAmenityInput, unknown, CreateAmenityData>({
    // Edit sends the same shape; the API ignores scope there
    resolver: thaiResolver(zodResolver(createAmenitySchema)),
    defaultValues: amenity ? toValues(amenity) : { code: "", name: "", scope: "HOTEL" },
  });
  const hasFieldError = FIELDS.some((f) => errors[f]?.type === "server");
  // Coming back later (the page stays mounted) shows a fresh form, not the last values / "saved"
  useResetOnLeave(() => {
    reset();
    mutation.reset();
  });

  const onSubmit = handleSubmit((data) => {
    mutation.reset();
    // A duplicate code is a 409 with fieldErrors — shown under the field
    const onError = (err: unknown) => applyServerFieldErrors(err, setError, FIELDS);
    if (isCreate) {
      create.mutate(data, { onSuccess: () => router.push("/amenities"), onError });
    } else {
      update.mutate(
        { code: data.code, name: data.name },
        {
          onSuccess: (saved) => {
            reset(toValues(saved));
            router.push("/amenities");
          },
          onError,
        },
      );
    }
  });

  const form = (
    <form id={formId} noValidate onSubmit={onSubmit}>
      <Card>
        <CardHeader>
          <CardTitle>{isCreate ? "สิ่งอำนวยความสะดวกใหม่" : "ข้อมูลสิ่งอำนวยความสะดวก"}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <Field id="amenity-name" label="ชื่อ" error={errors.name?.message}>
            <Input
              id="amenity-name"
              placeholder="เช่น Fitness center"
              aria-invalid={!!errors.name}
              {...register("name")}
            />
          </Field>
          <Field id="amenity-code" label="รหัส" error={errors.code?.message}>
            <Input
              id="amenity-code"
              placeholder="เช่น fitness"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={!!errors.code}
              aria-describedby="amenity-code-hint"
              {...register("code")}
            />
            <p id="amenity-code-hint" className="text-sm text-muted-foreground">
              ตัวพิมพ์เล็ก ตัวเลข - และ _ ใช้เลือกไอคอนบนเว็บลูกค้า
            </p>
          </Field>
          <Field id="amenity-scope" label="ใช้กับ" error={errors.scope?.message}>
            <Controller
              control={control}
              name="scope"
              render={({ field }) => (
                <SelectField
                  id="amenity-scope"
                  className="w-full"
                  aria-describedby="amenity-scope-hint"
                  options={SCOPE_OPTIONS}
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={!isCreate}
                />
              )}
            />
            {!isCreate && (
              <p id="amenity-scope-hint" className="text-sm text-muted-foreground">
                เปลี่ยนหลังสร้างแล้วไม่ได้
              </p>
            )}
          </Field>
        </CardContent>
      </Card>
    </form>
  );

  return (
    <>
      <FormHeader
        formId={formId}
        tabs={tabs}
        heading={heading}
        actions={actions}
        backHref="/amenities"
        isCreate={isCreate}
        createLabel="เพิ่มสิ่งอำนวยความสะดวก"
        isDirty={isDirty}
        isPending={isSubmitting || mutation.isPending}
        isSuccess={mutation.isSuccess}
        error={mutation.error}
        hasFieldError={hasFieldError}
        onDiscard={() => reset()}
      />
      {tabs ? <DetailsPanel>{form}</DetailsPanel> : form}
    </>
  );
}
