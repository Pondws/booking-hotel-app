"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { Check, Plus } from "lucide-react";
import { wishlistInputSchema, type WishlistInput } from "@booking/shared";
import { Button } from "@booking/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@booking/ui/components/dialog";
import { Input } from "@booking/ui/components/input";
import { Label } from "@booking/ui/components/label";
import { Skeleton } from "@booking/ui/components/skeleton";
import { cn } from "@booking/ui/lib/utils";
import { MODAL_SLIDE_UP } from "@/components/modal-motion";
import { Link } from "@/i18n/navigation";
import { useFormErrors } from "@/lib/form-errors";
import { useCreateWishlist, useToggleSaved, useWishlists } from "../hooks";

type Props = {
  hotelId: string;
  hotelName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** Airbnb-style: tick the lists this hotel belongs to, or make a new list (which saves it there too). */
export function SaveToWishlistDialog({ hotelId, hotelName, open, onOpenChange }: Props) {
  const t = useTranslations("wishlists");
  const tc = useTranslations("common.actions");
  const formErrors = useFormErrors();
  const { data: lists, isPending, isError, refetch, isFetching } = useWishlists();
  const toggle = useToggleSaved();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn("max-h-[85dvh] overflow-y-auto", MODAL_SLIDE_UP)}>
        <DialogHeader>
          <DialogTitle>{t("dialog.title")}</DialogTitle>
          <DialogDescription>{hotelName}</DialogDescription>
        </DialogHeader>

        {isPending ? (
          <div className="space-y-2" role="status" aria-busy="true" aria-label={t("loading")}>
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        ) : isError ? (
          <div className="space-y-2">
            <p className="text-sm">{t("errorShort")}</p>
            <Button variant="outline" size="sm" onClick={() => void refetch()} disabled={isFetching}>
              {isFetching ? t("retrying") : tc("retry")}
            </Button>
          </div>
        ) : (
          <>
            {lists.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("dialog.empty")}</p>
            ) : (
              <ul className="space-y-2" aria-label={t("yourLists")}>
                {lists.map((list) => {
                  const saved = list.hotelIds.includes(hotelId);
                  return (
                    <li key={list.id}>
                      <button
                        type="button"
                        aria-pressed={saved}
                        onClick={() => toggle.mutate({ wishlistId: list.id, hotelId, saved: !saved })}
                        className={cn(
                          "flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left text-sm outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50",
                          saved && "border-primary",
                        )}
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{list.name}</span>
                          <span className="text-xs text-muted-foreground">
                            {t("stays", { count: list.hotelIds.length })}
                          </span>
                        </span>
                        <span
                          aria-hidden
                          className={cn(
                            "flex size-6 shrink-0 items-center justify-center rounded-full border",
                            saved && "border-primary bg-primary text-primary-foreground",
                          )}
                        >
                          {saved && <Check className="size-4" />}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {toggle.isError && (
              <p role="alert" className="text-sm text-destructive">
                {formErrors.message(toggle.error)}
              </p>
            )}
            <NewListForm hotelId={hotelId} />
            <Link
              href="/wishlist"
              className="inline-flex min-h-6 items-center text-sm text-muted-foreground underline-offset-4 hover:underline"
            >
              {t("dialog.seeAll")}
            </Link>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function NewListForm({ hotelId }: { hotelId: string }) {
  const t = useTranslations("wishlists.create");
  const formErrors = useFormErrors();
  const create = useCreateWishlist();
  const toggle = useToggleSaved();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<WishlistInput>({
    resolver: formErrors.resolver(zodResolver(wishlistInputSchema)),
    defaultValues: { name: "" },
  });

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    create.mutate(values, {
      onSuccess: (list) => {
        reset({ name: "" });
        toggle.mutate({ wishlistId: list.id, hotelId, saved: true });
      },
      onError: (error) => {
        if (!formErrors.applyFieldErrors(error, setError, ["name"])) setFormError(formErrors.message(error));
      },
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate aria-label={t("label")} className="space-y-2 border-t pt-4">
      <Label htmlFor={`new-wishlist-${hotelId}`}>{t("label")}</Label>
      <div className="flex gap-2">
        <Input
          id={`new-wishlist-${hotelId}`}
          placeholder={t("placeholderDialog")}
          aria-invalid={!!errors.name}
          {...register("name")}
        />
        <Button type="submit" disabled={create.isPending}>
          <Plus aria-hidden className="size-4" />
          {create.isPending ? t("creating") : t("submit")}
        </Button>
      </div>
      {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
      {formError && (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      )}
    </form>
  );
}
