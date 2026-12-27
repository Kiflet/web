const YEAR = 60 * 60 * 24 * 365;

// Keeps how someone wants a page of the dashboard, in a cookie, so that the server
// draws it that way the next time.
export function remember(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/app; samesite=lax; max-age=${YEAR}`;
}
