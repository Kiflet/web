import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import type { ReactNode } from "react";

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
  return (
    <html lang={await getLocale()} className={fonts}>
      <body>
        {/* Client components get the words they need as props, so that no page
            carries every message. */}
        <NextIntlClientProvider messages={null}>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
