import localFont from "next/font/local";

const barlow = localFont({
  src: [
    { path: "./barlow-400.woff2", weight: "400" },
    { path: "./barlow-500.woff2", weight: "500" },
    { path: "./barlow-600.woff2", weight: "600" },
  ],
  variable: "--font-barlow",
  display: "swap",
});

const condensed = localFont({
  src: "./barlow-condensed-600.woff2",
  weight: "600",
  variable: "--font-barlow-condensed",
  display: "swap",
  adjustFontFallback: false,
});

// Fetched only by a page with Ethiopic letters on it.
const ethiopic = localFont({
  src: "./noto-sans-ethiopic.woff2",
  weight: "400 600",
  variable: "--font-ethiopic",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+1200-137F" }],
});

export const fonts = [barlow, condensed, ethiopic].map((font) => font.variable).join(" ");
