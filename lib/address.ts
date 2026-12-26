// A page's address with what is chosen on it, what isn't left out.
export function address(
  path: string,
  chosen: Record<string, string | number | null | undefined>,
): string {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(chosen))
    if (value) query.set(name, `${value}`);
  return query.size > 0 ? `${path}?${query}` : path;
}
