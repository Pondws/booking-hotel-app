import { useTranslations } from "next-intl";
import { BedDouble, Heart } from "lucide-react";
import { buttonVariants } from "@booking/ui/components/button";
import { cn } from "@booking/ui/lib/utils";
import { UserNav } from "@/features/auth/components/user-nav";
import { Link } from "@/i18n/navigation";
import { LanguageSwitcher } from "./language-switcher";
import { MAIN_NAV } from "./nav-links";

/** Mark + serif wordmark. `inverted` = on a bg-primary surface (the footer). */
export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <Link
      href="/"
      className={cn(
        "flex items-center gap-2 rounded-md outline-none focus-visible:ring-[3px]",
        inverted ? "focus-visible:ring-primary-foreground/70" : "focus-visible:ring-ring/50",
      )}
    >
      <span
        className={cn(
          "flex size-8 items-center justify-center rounded-md",
          inverted ? "bg-primary-foreground text-primary" : "bg-primary text-primary-foreground",
        )}
      >
        <BedDouble aria-hidden className="size-5" />
      </span>
      <span className="font-heading text-lg font-semibold">Booking Hotel</span>
    </Link>
  );
}

export function SiteHeader() {
  const t = useTranslations("common.nav");
  return (
    <header className="glass sticky top-0 z-40 border-b">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-6 px-4 py-3">
        <Logo />
        <nav aria-label={t("main")} className="hidden items-center gap-1 md:flex">
          {MAIN_NAV.map((item) => (
            <Link key={item.href} href={item.href} className={buttonVariants({ variant: "ghost", size: "sm" })}>
              {t(item.label)}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <LanguageSwitcher />
          <Link
            href="/wishlist"
            aria-label={t("wishlist")}
            className={buttonVariants({ variant: "ghost", size: "icon" })}
          >
            <Heart aria-hidden className="size-4" />
          </Link>
          <UserNav />
        </div>
      </div>
      {/* Phones: the main links scroll sideways under the logo row */}
      <nav aria-label={t("mainMobile")} className="border-t md:hidden">
        <ul className="mx-auto flex w-full max-w-6xl gap-1 overflow-x-auto px-4 py-1.5">
          {MAIN_NAV.map((item) => (
            <li key={item.href} className="shrink-0">
              <Link href={item.href} className={buttonVariants({ variant: "ghost", size: "sm" })}>
                {t(item.label)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
