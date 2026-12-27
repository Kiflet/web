import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  // Shipped as written; the lint and type checks run on their own in CI.
  transpilePackages: ["@kiflet/tokens"],
  // Where the operator's pages were, for the links in emails already sent.
  redirects: async () => [
    { source: "/app/platform/:path*", destination: "/platform/:path*", permanent: false },
  ],
  // What Caddy does in production: the browser's own calls go to the backend.
  rewrites: async () => {
    const api = process.env.API_INTERNAL_URL;
    return process.env.NODE_ENV === "development" && api
      ? [{ source: "/api/:path*", destination: `${api}/api/:path*` }]
      : [];
  },
};

export default createNextIntlPlugin("./lib/i18n/request.ts")(config);
