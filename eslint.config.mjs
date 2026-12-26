import next from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";
import { defineConfig, globalIgnores } from "eslint/config";

export default defineConfig([
  ...next,
  ...typescript,
  {
    rules: {
      // Nothing from data is ever put on a page as HTML (docs/architecture.md,
      // section 12).
      "react/no-danger": "error",
    },
  },
  globalIgnores([
    ".next/**",
    "next-env.d.ts",
    "packages/tokens/dist/**",
    "test-results*/**",
    "playwright-report/**",
  ]),
]);
