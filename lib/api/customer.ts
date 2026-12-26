import "server-only";

import { cache } from "react";

import { chosenLanguage } from "@/lib/i18n/chosen";
import type { Language } from "@/lib/i18n/language";
import { answer } from "./answer";
import { api } from "./server";

// A part of an address as the API is to get it. Next.js gives it encoded.
export function part(of: string): string {
  try {
    return decodeURIComponent(of);
  } catch {
    return of;
  }
}

// Without a language, the API answers in the one the company writes to its
// customers in.
const words = async () => ({ lang: await chosenLanguage() });

// Each is asked for once a request, by the page, its title and its language.
const load = cache(async (number: string) =>
  answer(
    api().GET("/track/{number}", { params: { path: { number }, query: await words() } }),
  ),
);
const confirmation = cache(async (token: string) =>
  answer(
    api().GET("/confirm/{token}", { params: { path: { token }, query: await words() } }),
  ),
);

export const getLoad = (number: string) => load(part(number).toUpperCase());
export const getDelivery = (token: string) => confirmation(part(token));

// The language of the company whose load or delivery is at this address.
export async function companyLanguage(path: string): Promise<Language | undefined> {
  const [, kind, id = ""] = /^\/(track|c)\/([^/]+)$/.exec(path) ?? [];
  if (!kind || (kind === "track" && ["phone", "mine"].includes(id))) return;
  const { data } = await (kind === "track" ? getLoad(id) : getDelivery(id));
  return data?.language as Language | undefined;
}
