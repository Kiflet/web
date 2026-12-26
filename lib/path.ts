// A part of an address as the API is to get it. Next.js gives it encoded.
export function part(of: string): string {
  try {
    return decodeURIComponent(of);
  } catch {
    return of;
  }
}

// The page of the dashboard someone was on their way to when they were asked to
// sign in, if it is one: never another site.
export function safeNext(next: unknown): string | undefined {
  if (typeof next !== "string" || !next.startsWith("/")) return;
  const here = "http://here";
  const url = URL.canParse(next, here) ? new URL(next, here) : undefined;
  if (url?.origin !== here || !/^\/(app|platform)(\/|$)/.test(url.pathname)) return;
  return url.pathname + url.search;
}
