import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { notFound } from "next/navigation";
import * as rootParams from "next/root-params";
import { messagesFor } from "@/messages";
import { routing } from "./routing";

// The locale comes from the root param (app/[locale]), so pages stay statically renderable — no
// setRequestLocale needed. `dynamicParams = false` doesn't work with Cache Components, so an unknown
// locale is rejected here instead.
export default getRequestConfig(async ({ locale: override }) => {
  const param = override ?? (await rootParams.locale());
  if (!hasLocale(routing.locales, param)) notFound();
  return { locale: param, messages: messagesFor(param), timeZone: "Asia/Bangkok" };
});
