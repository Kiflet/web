export const languages = ["en", "am"] as const;
export type Language = (typeof languages)[number];

// The cookie the Go pages use, so a choice made on one side holds on the other.
export const LANGUAGE_COOKIE = "lang";
export const LANGUAGE_HEADER = "x-kiflet-lang";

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

// ?lang=, then the cookie, then the browser's, then English. The company's own
// language comes between the cookie and the browser's once a page has it.
export function chooseLanguage(from: {
  asked?: string | null;
  cookie?: string | null;
  accept?: string | null;
}): Language {
  if (isLanguage(from.asked)) return from.asked;
  if (isLanguage(from.cookie)) return from.cookie;
  return fromAcceptLanguage(from.accept) ?? "en";
}
