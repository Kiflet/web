import "server-only";

import { cookies, headers } from "next/headers";

import { isLanguage, LANGUAGE_COOKIE, LANGUAGE_HEADER, type Language } from "./language";

// The language the reader has chosen, now or before, if they have.
export async function chosenLanguage(): Promise<Language | undefined> {
  const [requestHeaders, requestCookies] = await Promise.all([headers(), cookies()]);
  return [
    requestHeaders.get(LANGUAGE_HEADER),
    requestCookies.get(LANGUAGE_COOKIE)?.value,
  ].find(isLanguage);
}
