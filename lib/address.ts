export type Chosen = Record<string, string | number | string[] | null | undefined>;

// A page's address with what is chosen on it, what isn't left out. A list is given
// once for each.
export function address(path: string, chosen: Chosen): string {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(chosen))
    for (const one of Array.isArray(value) ? value : [value])
      if (one) query.append(name, `${one}`);
  return query.size > 0 ? `${path}?${query}` : path;
}
