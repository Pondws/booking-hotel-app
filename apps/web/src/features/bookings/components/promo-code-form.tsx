"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { promoCodeField, type Availability } from "@booking/shared";
import { Button } from "@booking/ui/components/button";
import { Input } from "@booking/ui/components/input";
import { Label } from "@booking/ui/components/label";
import { usePathname, useRouter } from "@/i18n/navigation";

type Props = {
  /** The code in the URL (already normalised). */
  current: string | undefined;
  /** What the API said about it; undefined while the quote loads. */
  status: Availability["promoCode"] | undefined;
  /** The code the quote actually used (a bigger automatic deal can win). */
  appliedCode: string | null | undefined;
};

/** Promo code box on /book. The code lives in the URL (`promo`), so the quote and the hold both use it. */
export function PromoCodeForm({ current, status, appliedCode }: Props) {
  const t = useTranslations("bookings.promo");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const setCode = (code: string | null) => {
    const sp = new URLSearchParams(searchParams.toString());
    if (code === null) sp.delete("promo");
    else sp.set("promo", code);
    router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
  };

  if (current) {
    const invalid = status?.valid === false;
    const outranked = status?.valid === true && appliedCode !== undefined && appliedCode !== current;
    return (
      <div className="space-y-1 rounded-md border p-3 text-sm">
        <div className="flex items-center justify-between gap-3">
          <span>
            {t("code")} <span className="font-medium tabular-nums">{current}</span>
          </span>
          <Button type="button" variant="link" size="sm" className="h-auto px-0" onClick={() => setCode(null)}>
            {t("remove")}
          </Button>
        </div>
        {invalid && (
          <p role="alert" className="text-destructive">
            {t("invalid")}
          </p>
        )}
        {outranked && <p className="text-muted-foreground">{t("outranked")}</p>}
      </div>
    );
  }

  return (
    <form
      noValidate
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        const parsed = promoCodeField.safeParse(value);
        if (!parsed.success) {
          setError(t("format"));
          return;
        }
        setError(null);
        setValue("");
        setCode(parsed.data);
      }}
    >
      <Label htmlFor="promo-code">{t("label")}</Label>
      <div className="flex gap-2">
        <Input
          id="promo-code"
          value={value}
          autoComplete="off"
          aria-invalid={error !== null}
          aria-describedby={error ? "promo-code-error" : undefined}
          onChange={(event) => setValue(event.target.value)}
        />
        <Button type="submit" variant="outline">
          {t("apply")}
        </Button>
      </div>
      {error && (
        <p id="promo-code-error" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
