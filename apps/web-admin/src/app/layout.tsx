import type { Metadata } from "next";
import { Geist_Mono, IBM_Plex_Sans_Thai, Pridi } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

// One family for Thai and Latin so both scripts share metrics and weights (globals.css sets font-sans)
const plexSansThai = IBM_Plex_Sans_Thai({
  variable: "--font-plex-thai",
  weight: ["400", "500", "600", "700"],
  subsets: ["thai", "latin"],
});

// Brand only (sidebar wordmark, login headline — `font-heading`): the customer site's heading serif
const pridi = Pridi({
  variable: "--font-pridi",
  subsets: ["thai", "latin"],
  weight: ["600"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ระบบจัดการโรงแรม",
  description: "ระบบหลังบ้านสำหรับจัดการโรงแรม ห้องพัก และราคา",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="th"
      className={`${plexSansThai.variable} ${pridi.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col"><Providers>{children}</Providers></body>
    </html>
  );
}
