import type { operations } from "@kiflet/api";

import { listed } from "./api/listed";

export type AlertQuery = Omit<
  NonNullable<operations["listAlerts"]["parameters"]["query"]>,
  "per_page"
>;

// What the alerts page's address asks for; the API refuses a value it doesn't know.
export function alertQuery(asked: Record<string, string | string[] | undefined>) {
  const { page } = listed(asked);
  const text = (name: string) => {
    const value = asked[name];
    return (typeof value === "string" && value) || undefined;
  };
  // Those that are open are the page without a tab.
  const tab = text("tab");
  return {
    tab: tab === "open" ? undefined : tab,
    type: text("type"),
    severity: text("severity"),
    page: page > 1 ? page : undefined,
  } satisfies AlertQuery;
}
