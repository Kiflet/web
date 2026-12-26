export const languages = ["en", "am"] as const;
export type Language = (typeof languages)[number];

// The cookie the Go pages use, so a choice made on one side holds on the other.
export const LANGUAGE_COOKIE = "lang";
export const LANGUAGE_HEADER = "x-kiflet-lang";
// The address of the page, with its search, which Next.js doesn't tell a layout.
export const PATH_HEADER = "x-kiflet-path";

export function isLanguage(value: unknown): value is Language {
  return languages.includes(value as Language);
}

// The first language of an Accept-Language header that Kiflet has.
export function fromAcceptLanguage(header: string | null | undefined): Language | null {
  const wanted = (header ?? "")
    .split(",")
    .map((part) => {
      const [tag = "", ...rest] = part.trim().split(";");
      const q = rest.map((p) => /^\s*q=([\d.]+)/.exec(p)?.[1]).find(Boolean);
      return { tag: tag.toLowerCase().split("-")[0], q: q === undefined ? 1 : Number(q) };
    })
    .filter(({ q }) => q > 0)
    .sort((a, b) => b.q - a.q);
  for (const { tag } of wanted) if (isLanguage(tag)) return tag;
  return null;
}
