import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

// Adds the locale prefix to bare paths (`/hotels` → `/th/hotels`) and remembers the choice in NEXT_LOCALE
export default createMiddleware(routing);

export const config = {
  // Everything except Next internals and files with an extension (favicon.ico, /videos/hero.mp4, ...)
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
