"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@booking/ui/components/badge";
import { useHealth } from "../hooks";

export function ApiStatus() {
  const t = useTranslations("common.health");
  const { data, isPending, isError } = useHealth();
  if (isPending) return <Badge variant="secondary">{t("checking")}</Badge>;
  if (isError) return <Badge variant="destructive">{t("apiDown")}</Badge>;
  return <Badge variant={data.db ? "default" : "destructive"}>{data.db ? t("online") : t("dbDown")}</Badge>;
}
