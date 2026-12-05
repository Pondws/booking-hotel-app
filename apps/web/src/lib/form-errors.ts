import { useCallback, useMemo } from "react";
import type { FieldPath, FieldValues, Resolver, UseFormSetError } from "react-hook-form";
import { useLocale, useTranslations } from "next-intl";
import { z } from "zod";
import { ApiError } from "@/lib/api";
import { localizedResolver, toThai } from "@/lib/messages-th";

const detailsSchema = z.object({ fieldErrors: z.record(z.string(), z.array(z.string())) });

/** Maps a server VALIDATION_FAILED `details.fieldErrors` onto form fields. Returns true if any were mapped. */
function applyServerFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly FieldPath<T>[],
  localize: (message: string) => string,
): boolean {
  if (!(error instanceof ApiError) || error.code !== "VALIDATION_FAILED") return false;
  const parsed = detailsSchema.safeParse(error.details);
  if (!parsed.success) return false;
  let mapped = false;
  for (const field of fields) {
    const message = parsed.data.fieldErrors[field]?.[0];
    if (message !== undefined) {
      setError(field, { type: "server", message: localize(message) });
      mapped = true;
    }
  }
  return mapped;
}

/** An English message from the API / `@booking/shared` in the page's language. */
export function useLocalizeMessage(): (message: string) => string {
  const locale = useLocale();
  return useCallback((message: string) => (locale === "th" ? toThai(message) : message), [locale]);
}

/**
 * Form helpers in the page's language:
 * - `resolver(zodResolver(schema))` — field messages translated
 * - `applyFieldErrors(error, setError, fields)` — server `fieldErrors` → react-hook-form; true if any mapped
 * - `message(error)` — human message for an API error that is not tied to a field
 */
export function useFormErrors() {
  const localize = useLocalizeMessage();
  const t = useTranslations("common.errors");
  return useMemo(
    () => ({
      localize,
      resolver: <T extends FieldValues, C, O>(resolver: Resolver<T, C, O>) => localizedResolver(resolver, localize),
      applyFieldErrors: <T extends FieldValues>(
        error: unknown,
        setError: UseFormSetError<T>,
        fields: readonly FieldPath<T>[],
      ) => applyServerFieldErrors(error, setError, fields, localize),
      message: (error: unknown): string => {
        if (error instanceof ApiError) {
          if (error.status === 429 || error.code === "RATE_LIMITED") return t("tooMany");
          return localize(error.message);
        }
        return t("generic");
      },
    }),
    [localize, t],
  );
}
