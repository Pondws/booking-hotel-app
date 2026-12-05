import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Points next-intl at src/i18n/request.ts (locale + messages per request)
const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  // Internal workspace packages ship TypeScript source
  transpilePackages: ["@booking/ui", "@booking/shared"],
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Every hotel / room image is uploaded through web-admin into a public Supabase Storage bucket
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" }],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
