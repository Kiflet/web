import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { getLocale } from "next-intl/server";
import type { ReactNode } from "react";

import { ReaderLanguageProvider } from "@/lib/i18n/reader";
import { isTheme, THEME_COOKIE } from "@/lib/theme";
import { fonts } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Kiflet", template: "%s · Kiflet" },
  description: "Shipment tracking and proof of delivery for Ethiopian trucking companies",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#00482a" },
    { media: "(prefers-color-scheme: dark)", color: "#062a1a" },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [language, jar] = await Promise.all([getLocale(), cookies()]);
  const theme = jar.get(THEME_COOKIE)?.value;
  return (
    <html
      lang={language}
      className={fonts}
      data-theme={isTheme(theme) ? theme : undefined}
    >
      <body>
        {/* Client components get the words they need as props, so that no page
            carries every message. */}
        <ReaderLanguageProvider language={language}>{children}</ReaderLanguageProvider>
      </body>
    </html>
  );
}
