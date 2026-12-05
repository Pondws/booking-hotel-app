"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { ArrowLeft, Heart, Pencil } from "lucide-react";
import { wishlistInputSchema, type WishlistDetail, type WishlistInput } from "@booking/shared";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@booking/ui/components/alert-dialog";
import { Button } from "@booking/ui/components/button";
import { Input } from "@booking/ui/components/input";
import { Label } from "@booking/ui/components/label";
import { Skeleton } from "@booking/ui/components/skeleton";
import { MODAL_SLIDE_UP } from "@/components/modal-motion";
import { HotelCard, HotelCardSkeleton } from "@/features/hotels/components/hotel-card";
import { Link, useRouter } from "@/i18n/navigation";
import { ApiError } from "@/lib/api";
import { useFormErrors } from "@/lib/form-errors";
import { useDeleteWishlist, useRenameWishlist, useWishlist } from "../hooks";

const GRID = "grid gap-5 sm:grid-cols-2 lg:grid-cols-3";
const NO_STAY = {};

function BackLink() {
  const t = useTranslations("wishlists.detail");
  return (
    <Link
      href="/wishlist"
      className="inline-flex min-h-6 items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline"
    >
      <ArrowLeft aria-hidden className="size-4" />
      {t("back")}
    </Link>
  );
}

export function WishlistDetailView({ wishlistId }: { wishlistId: string }) {
  const t = useTranslations("wishlists");
  const tc = useTranslations("common.actions");
  const { data: list, isPending, isError, error, refetch, isFetching } = useWishlist(wishlistId);

  if (isPending) return <WishlistDetailSkeleton />;
  if (isError) {
    if (error instanceof ApiError && error.status === 404) {
      return (
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight">{t("detail.notFound")}</h1>
          <p className="text-sm text-muted-foreground">{t("detail.notFoundHint")}</p>
          <BackLink />
        </div>
      );
    }
    return (
      <div className="space-y-3">
        <BackLink />
        <div className="space-y-3 rounded-xl border p-6 text-center">
          <p className="text-sm">{t("error")}</p>
          <Button variant="outline" onClick={() => void refetch()} disabled={isFetching}>
            {isFetching ? t("retrying") : tc("retry")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <BackLink />
        {/* Remount after a rename so the form starts from the saved name */}
        <WishlistHeader key={list.name} list={list} />
      </header>
      {list.hotels.length === 0 ? (
        <div className="space-y-2 rounded-xl border p-8 text-center">
          <Heart aria-hidden className="mx-auto size-8 text-muted-foreground" />
          <p className="font-medium">{t("detail.emptyTitle")}</p>
          <p className="text-sm text-muted-foreground">{t("detail.emptyHint")}</p>
          <Link href="/hotels" className="inline-flex min-h-6 items-center text-sm underline underline-offset-4">
            {t("empty.findStays")}
          </Link>
        </div>
      ) : (
        <ul className={GRID} aria-label={t("detail.staysIn", { name: list.name })}>
          {list.hotels.map((hotel, i) => (
            <li key={hotel.id}>
              <HotelCard hotel={hotel} stay={NO_STAY} priority={i < 3} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function WishlistHeader({ list }: { list: WishlistDetail }) {
  const t = useTranslations("wishlists");
  const [editing, setEditing] = useState(false);
  if (editing) return <RenameForm list={list} onDone={() => setEditing(false)} />;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h1 className="truncate text-2xl font-semibold tracking-tight">{list.name}</h1>
        <p className="text-sm text-muted-foreground">{t("stays", { count: list.hotels.length })}</p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
          <Pencil aria-hidden className="size-4" />
          {t("detail.rename")}
        </Button>
        <DeleteWishlistDialog list={list} />
      </div>
    </div>
  );
}

function RenameForm({ list, onDone }: { list: WishlistDetail; onDone: () => void }) {
  const t = useTranslations("wishlists.detail");
  const tc = useTranslations("common.actions");
  const formErrors = useFormErrors();
  const rename = useRenameWishlist(list.id);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<WishlistInput>({
    resolver: formErrors.resolver(zodResolver(wishlistInputSchema)),
    defaultValues: { name: list.name },
  });

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    rename.mutate(values, {
      onSuccess: onDone,
      onError: (error) => {
        if (!formErrors.applyFieldErrors(error, setError, ["name"])) setFormError(formErrors.message(error));
      },
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate aria-label={t("renameLabel")} className="max-w-sm space-y-2">
      <Label htmlFor="wishlist-rename">{t("nameLabel")}</Label>
      <Input id="wishlist-rename" autoFocus aria-invalid={!!errors.name} {...register("name")} />
      {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
      {formError && (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={rename.isPending}>
          {rename.isPending ? t("saving") : tc("save")}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onDone} disabled={rename.isPending}>
          {tc("cancel")}
        </Button>
      </div>
    </form>
  );
}

function DeleteWishlistDialog({ list }: { list: WishlistDetail }) {
  const t = useTranslations("wishlists.detail");
  const tc = useTranslations("common.actions");
  const formErrors = useFormErrors();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const remove = useDeleteWishlist(list.id);
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (remove.isPending) return;
        if (next) remove.reset();
        setOpen(next);
      }}
    >
      <AlertDialogTrigger asChild>
        <Button variant="outline" size="sm" className="text-destructive">
          {t("delete")}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className={MODAL_SLIDE_UP}>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("deleteTitle", { name: list.name })}</AlertDialogTitle>
          <AlertDialogDescription>{t("deleteBody", { count: list.hotels.length })}</AlertDialogDescription>
        </AlertDialogHeader>
        {remove.isError && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {formErrors.message(remove.error)}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={remove.isPending}>{tc("cancel")}</AlertDialogCancel>
          <AlertDialogAction
            disabled={remove.isPending}
            variant="destructive"
            onClick={(event) => {
              // Stay open to show a failure
              event.preventDefault();
              remove.mutate(undefined, { onSuccess: () => router.replace("/wishlist") });
            }}
          >
            {remove.isPending ? t("deleting") : t("delete")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function WishlistDetailSkeleton() {
  const t = useTranslations("wishlists");
  return (
    <div className="space-y-6" role="status" aria-busy="true" aria-label={t("loading")}>
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-8 w-1/3" />
      <div className={GRID}>
        {Array.from({ length: 3 }, (_, i) => (
          <HotelCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
