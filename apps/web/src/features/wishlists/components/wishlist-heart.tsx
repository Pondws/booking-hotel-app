"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Heart } from "lucide-react";
import { Button } from "@booking/ui/components/button";
import { cn } from "@booking/ui/lib/utils";
import { rememberReturnPath } from "@/features/auth/auth-navigation";
import { useMe } from "@/features/auth/hooks";
import { useRouter } from "@/i18n/navigation";
import { useSavedHotelIds } from "../hooks";
import { SaveToWishlistDialog } from "./save-to-wishlist-dialog";

type Props = {
  hotelId: string;
  hotelName: string;
  /** "overlay" = round button on a photo (hotel card); "inline" = outline button with a label (hotel page). */
  variant?: "overlay" | "inline";
  className?: string;
};

/**
 * Filled when the hotel is in any list. Signed out → login (back here after); signed in → the save dialog.
 * Must sit outside the card's <Link> (no interactive element inside a link).
 */
export function WishlistHeart({ hotelId, hotelName, variant = "overlay", className }: Props) {
  const t = useTranslations("wishlists.heart");
  const router = useRouter();
  const { data: me } = useMe();
  const saved = useSavedHotelIds().has(hotelId);
  const [open, setOpen] = useState(false);

  const onClick = () => {
    if (!me) {
      // Login dialog over this page; closing it or signing in comes back here
      rememberReturnPath();
      router.push("/login");
      return;
    }
    setOpen(true);
  };

  const label = saved ? t("saved", { hotel: hotelName }) : t("save", { hotel: hotelName });
  const icon = <Heart aria-hidden className={cn("size-5", saved && "fill-primary text-primary")} />;

  return (
    <>
      {variant === "overlay" ? (
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={label}
          aria-haspopup="dialog"
          onClick={onClick}
          className={cn("rounded-full border-0 bg-background/90 shadow-sm hover:bg-background", className)}
        >
          {icon}
        </Button>
      ) : (
        <Button
          type="button"
          variant="outline"
          aria-label={label}
          aria-haspopup="dialog"
          onClick={onClick}
          className={className}
        >
          {icon}
          {saved ? t("savedShort") : t("saveShort")}
        </Button>
      )}
      {me && <SaveToWishlistDialog hotelId={hotelId} hotelName={hotelName} open={open} onOpenChange={setOpen} />}
    </>
  );
}
