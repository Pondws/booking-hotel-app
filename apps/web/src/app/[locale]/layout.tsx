import type { Metadata } from "next";
import { Anuphan, Geist_Mono, Pridi } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import "../globals.css";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { AuthDialogProvider } from "@/features/auth/components/auth-modal";
import { routing } from "@/i18n/routing";
import { Providers } from "./providers";

// One variable family for Thai and Latin (modern loopless Thai) so both scripts share metrics and weights
// (globals.css sets font-sans)
const anuphan = Anuphan({
  variable: "--font-anuphan",
  subsets: ["thai", "latin"],
});

// Headings (h1/h2 via globals.css, `font-heading`): a Thai + Latin serif with Latin-style terminals
const pridi = Pridi({
  variable: "--font-pridi",
  subsets: ["thai", "latin"],
  weight: ["500", "600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common.meta");
  return {
    title: t("title"),
    description: t("description"),
    alternates: { languages: Object.fromEntries(routing.locales.map((l) => [l, `/${l}`])) },
  };
}

// The root layout (app/[locale] is the top segment). AuthDialogProvider = login / register as a dialog over
// whatever page is open (state only, no URL). The locale comes from the root param via i18n/request.ts.
export default async function RootLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={`${anuphan.variable} ${pridi.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <NextIntlClientProvider>
          <Providers>
            <AuthDialogProvider>
              <SiteHeader />
              <div className="flex flex-1 flex-col">{children}</div>
              <SiteFooter />
            </AuthDialogProvider>
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
