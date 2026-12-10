import type { NextConfig } from "next";

/**
 * Two build modes:
 *
 *  - Default (`npm run dev` / `npm run build` / `npm start`): a normal server
 *    build. Serves the pages AND the AI route handlers under /api/ai/*.
 *
 *  - Mobile (`npm run build:mobile`, sets MOBILE_EXPORT=1): a static export
 *    to ./out for Capacitor (webDir "out"). Route handlers can't be exported,
 *    so they live in files named `route.api.ts` and the ".api.ts" page
 *    extension is only registered in server mode — in the export Next simply
 *    doesn't see them. The exported client calls the API at
 *    NEXT_PUBLIC_API_BASE_URL (absolute origin of a deployed server build);
 *    without it the app runs on its offline fallbacks.
 */
const isMobileExport = process.env.MOBILE_EXPORT === "1";

const nextConfig: NextConfig = {
  ...(isMobileExport ? { output: "export" as const } : {}),
  pageExtensions: isMobileExport ? ["tsx", "ts"] : ["tsx", "ts", "api.ts"],
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  // The dev badge sits bottom-left and covers the sidebar's pinned controls.
  devIndicators: false,
  env: {
    NEXT_PUBLIC_STATIC_EXPORT: isMobileExport ? "1" : "",
  },
};

export default nextConfig;
