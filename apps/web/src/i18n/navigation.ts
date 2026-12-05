import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

/**
 * Locale-aware replacements for next/link and next/navigation: hrefs are written without the locale
 * (`/hotels`) and these add the current one. Use these, never `next/link` / next/navigation's
 * useRouter, usePathname or redirect (useSearchParams, useParams and notFound still come from next/navigation).
 */
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
