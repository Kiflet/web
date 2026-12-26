type Asked = Record<string, string | string[] | undefined>;

// What a list's address asks for: its tab, its search and its page.
export function listed(asked: Asked) {
  const text = (name: string) => {
    const value = asked[name];
    return (typeof value === "string" && value.trim()) || undefined;
  };
  const tab = text("tab");
  return {
    // All of them is the page without one.
    tab: tab === "all" ? undefined : tab,
    q: text("q"),
    page: Math.max(1, Math.trunc(Number(text("page") ?? 1)) || 1),
  };
}
