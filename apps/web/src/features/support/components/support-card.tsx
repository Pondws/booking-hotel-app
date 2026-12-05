"use client";

import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { MessageCircle } from "lucide-react";
import {
  BOOKING_TZ,
  SUPPORT_MESSAGE_MAX,
  SUPPORT_TOPICS,
  createSupportRequestSchema,
  type CreateSupportRequestData,
  type CreateSupportRequestInput,
  type SupportRequest,
} from "@booking/shared";
import { Badge } from "@booking/ui/components/badge";
import { Button } from "@booking/ui/components/button";
import { Label } from "@booking/ui/components/label";
import { SelectField } from "@booking/ui/components/select-field";
import { Skeleton } from "@booking/ui/components/skeleton";
import { Textarea } from "@booking/ui/components/textarea";
import { intlLocale, useFormat } from "@/features/hotels/format";
import { Link } from "@/i18n/navigation";
import { useFormErrors } from "@/lib/form-errors";
import { useCreateSupportRequest, useSupportRequests } from "../hooks";

// Hotel time, like every other date on the site (staff reply from the hotel's time zone)
function useDateTime(): Intl.DateTimeFormat {
  const { locale } = useFormat();
  return new Intl.DateTimeFormat(intlLocale(locale), { dateStyle: "medium", timeStyle: "short", timeZone: BOOKING_TZ });
}

/** "Contact the team" on the booking page: past requests with staff replies, plus a new-message form. */
export function SupportCard({ code }: { code: string }) {
  const t = useTranslations("support");
  const tc = useTranslations("common.actions");
  const { data, isPending, isError, refetch, isFetching } = useSupportRequests(code);
  const [writing, setWriting] = useState(false);

  return (
    <section aria-labelledby="support-heading" className="space-y-4 rounded-xl border p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 id="support-heading" className="flex items-center gap-2 text-lg font-semibold">
            <MessageCircle aria-hidden className="size-5" />
            {t("title")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t.rich("intro", {
              faq: (chunks) => (
                <Link href="/help" className="underline underline-offset-4">
                  {chunks}
                </Link>
              ),
            })}
          </p>
        </div>
        {!writing && (
          <Button type="button" variant="outline" onClick={() => setWriting(true)}>
            {t("write")}
          </Button>
        )}
      </div>

      {writing && <SupportForm code={code} onDone={() => setWriting(false)} />}

      {isPending ? (
        <Skeleton className="h-16 w-full" />
      ) : isError ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
          <span>{t("error")}</span>
          <Button size="sm" variant="outline" onClick={() => void refetch()} disabled={isFetching}>
            {tc("retry")}
          </Button>
        </div>
      ) : data.length === 0 ? (
        !writing && <p className="text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="space-y-3">
          {data.map((r) => (
            <RequestItem key={r.id} request={r} />
          ))}
        </ul>
      )}
    </section>
  );
}

function RequestItem({ request }: { request: SupportRequest }) {
  const t = useTranslations("support");
  const dateTime = useDateTime();
  return (
    <li className="space-y-2 rounded-lg bg-muted/50 p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-medium">{t(`topics.${request.topic}`)}</span>
        {request.status === "OPEN" ? <Badge variant="secondary">{t("open")}</Badge> : <Badge>{t("answered")}</Badge>}
      </div>
      <p className="whitespace-pre-line">{request.message}</p>
      <p className="text-xs text-muted-foreground">{dateTime.format(new Date(request.createdAt))}</p>
      {request.reply && (
        <div className="space-y-1 border-l-2 border-primary pl-3">
          <p className="text-xs font-medium text-primary">{t("reply")}</p>
          <p className="whitespace-pre-line">{request.reply}</p>
          {request.resolvedAt && (
            <p className="text-xs text-muted-foreground">{dateTime.format(new Date(request.resolvedAt))}</p>
          )}
        </div>
      )}
    </li>
  );
}

function SupportForm({ code, onDone }: { code: string; onDone: () => void }) {
  const t = useTranslations("support");
  const tc = useTranslations("common.actions");
  const formErrors = useFormErrors();
  const topicOptions = SUPPORT_TOPICS.map((value) => ({ value, label: t(`topics.${value}`) }));
  const mutation = useCreateSupportRequest(code);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<CreateSupportRequestInput, unknown, CreateSupportRequestData>({
    resolver: formErrors.resolver(zodResolver(createSupportRequestSchema)),
    defaultValues: { topic: "SPECIAL_REQUEST", message: "" },
  });
  const length = useWatch({ control, name: "message" })?.length ?? 0;
  const formError =
    mutation.isError && !Object.keys(errors).length ? formErrors.message(mutation.error) : undefined;

  return (
    <form
      noValidate
      className="space-y-4 rounded-lg border p-4"
      onSubmit={handleSubmit((data) =>
        mutation.mutate(data, {
          onSuccess: onDone,
          onError: (err) => formErrors.applyFieldErrors(err, setError, ["topic", "message"]),
        }),
      )}
    >
      <div className="space-y-2">
        <Label htmlFor="support-topic">{t("topic")}</Label>
        <Controller
          control={control}
          name="topic"
          render={({ field }) => (
            <SelectField
              id="support-topic"
              className="w-full sm:w-64"
              options={topicOptions}
              value={field.value}
              onValueChange={field.onChange}
            />
          )}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="support-message">{t("message")}</Label>
        <Textarea
          id="support-message"
          rows={4}
          maxLength={SUPPORT_MESSAGE_MAX}
          placeholder={t("placeholder")}
          aria-invalid={!!errors.message}
          aria-describedby="support-message-count"
          {...register("message", { onChange: () => mutation.reset() })}
        />
        <div className="flex justify-between gap-4">
          <p className="text-sm text-destructive">{errors.message?.message}</p>
          <p id="support-message-count" className="text-xs text-muted-foreground tabular-nums">
            {length}/{SUPPORT_MESSAGE_MAX}
          </p>
        </div>
      </div>
      {formError && (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? t("sending") : t("send")}
        </Button>
        <Button type="button" variant="ghost" disabled={mutation.isPending} onClick={onDone}>
          {tc("cancel")}
        </Button>
      </div>
    </form>
  );
}
