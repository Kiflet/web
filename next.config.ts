import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  // Shipped as written; the lint and type checks run on their own in CI.
  transpilePackages: ["@kiflet/tokens"],
};

export default createNextIntlPlugin("./lib/i18n/request.ts")(config);
