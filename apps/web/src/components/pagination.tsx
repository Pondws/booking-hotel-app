import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@booking/ui/components/button";
import { Link } from "@/i18n/navigation";

type Props = {
  page: number;
  totalPages: number;
  hrefFor: (page: number) => string;
  label?: string;
};

export function Pagination({ page, totalPages, hrefFor, label }: Props) {
  const t = useTranslations("common.pagination");
  if (totalPages <= 1 && page <= 1) return null;
  const hasPrev = page > 1;
  const hasNext = page < totalPages;

  return (
    <nav aria-label={label ?? t("label")} className="flex items-center justify-between gap-4">
      {hasPrev ? (
        <Button asChild variant="outline">
          <Link href={hrefFor(Math.min(page - 1, totalPages))} rel="prev">
            <ChevronLeft aria-hidden className="size-4" />
            {t("previous")}
          </Link>
        </Button>
      ) : (
        <Button variant="outline" disabled>
          <ChevronLeft aria-hidden className="size-4" />
          {t("previous")}
        </Button>
      )}
      <p className="text-sm text-muted-foreground tabular-nums">{t("pageOf", { page, total: totalPages })}</p>
      {hasNext ? (
        <Button asChild variant="outline">
          <Link href={hrefFor(page + 1)} rel="next">
            {t("next")}
            <ChevronRight aria-hidden className="size-4" />
          </Link>
        </Button>
      ) : (
        <Button variant="outline" disabled>
          {t("next")}
          <ChevronRight aria-hidden className="size-4" />
        </Button>
      )}
    </nav>
  );
}
