import { useTranslations } from "next-intl";
import { CreditCard, ShieldCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { FOOTER_NAV } from "./nav-links";
import { Logo } from "./site-header";

/** Navy band that closes every page; text at ≥ 80% white keeps 4.5:1 on the primary fill. */
export function SiteFooter() {
  const t = useTranslations("common");
  return (
    <footer className="mt-16 bg-primary text-primary-foreground">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
          <Logo inverted />
          <p className="text-sm text-primary-foreground/80">{t("footer.tagline")}</p>
          <ul className="space-y-1.5 text-sm text-primary-foreground/80">
            <li className="flex items-center gap-2">
              <ShieldCheck aria-hidden className="size-4" />
              {t("footer.securePayment")}
            </li>
            <li className="flex items-center gap-2">
              <CreditCard aria-hidden className="size-4" />
              {t("footer.cards")}
            </li>
          </ul>
        </div>
        {FOOTER_NAV.map((group) => (
          <nav key={group.title} aria-label={t(`nav.${group.title}`)} className="space-y-3">
            <h2 className="text-base font-semibold">{t(`nav.${group.title}`)}</h2>
            <ul className="space-y-2 text-sm">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="rounded-sm text-primary-foreground/80 underline-offset-4 outline-none transition-colors duration-200 hover:text-primary-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-primary-foreground/70"
                  >
                    {t(`nav.${link.label}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-primary-foreground/15">
        <p className="mx-auto w-full max-w-6xl px-4 py-4 text-xs text-primary-foreground/80">{t("footer.copyright")}</p>
      </div>
    </footer>
  );
}
