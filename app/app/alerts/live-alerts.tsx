"use client";

import type { Schema } from "@kiflet/api";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useSyncExternalStore, type ComponentProps } from "react";

import { AlertsPage } from "@/components/alerts/alerts-page";
import { RulesPanel } from "@/components/alerts/rules";
import type { AlertQuery } from "@/lib/alerts";
import { asked, fetched } from "@/lib/api/browser";
import { useLive } from "@/lib/live/use-live";

const lookedAt = (change: () => void) => {
  document.addEventListener("visibilitychange", change);
  return () => document.removeEventListener("visibilitychange", change);
};

// Whoever looks at this page has seen what is new: the count beside its name goes.
function useSeen() {
  const queries = useQueryClient();
  const looking = useSyncExternalStore(
    lookedAt,
    () => document.visibilityState === "visible",
    () => false,
  );
  // As the frame around the page has it.
  const { data: me } = useQuery<Schema<"Me">>({
    queryKey: ["me"],
    queryFn: () => fetched((api) => api.GET("/me")),
    enabled: false,
  });
  const fresh = me?.counts.alerts ?? 0;
  useEffect(() => {
    if (!looking || fresh === 0) return;
    void asked((api) => api.POST("/alerts/read")).then(({ refusal }) => {
      if (!refusal) void queries.invalidateQueries({ queryKey: ["me"] });
    });
  }, [queries, looking, fresh]);
}

// The alerts as the address asks for them, kept up to date.
export function LiveAlerts({
  list,
  resolved,
  asOf,
  query,
  rules,
  ...page
}: {
  list: Schema<"AlertList">;
  resolved?: Schema<"AlertList">;
  asOf: number;
  query: AlertQuery;
  rules: ComponentProps<typeof RulesPanel>;
} & Pick<ComponentProps<typeof AlertsPage>, "resolve">) {
  useSeen();
  const { data, now } = useLive(
    ["alerts", query],
    (api) => api.GET("/alerts", { params: { query } }),
    list,
    asOf,
  );
  const { data: over } = useLive<Schema<"AlertList"> | null>(
    ["alerts", "resolved", Boolean(resolved)],
    (api) => api.GET("/alerts", { params: { query: RESOLVED } }),
    resolved ?? null,
    asOf,
    { inUse: !resolved },
  );
  return (
    <AlertsPage
      {...page}
      list={data}
      resolved={over?.alerts ?? []}
      query={query}
      canChoose={rules.rules.actions.includes("edit")}
      rules={<RulesPanel {...rules} />}
      now={now}
      base="/app"
    />
  );
}

const RESOLVED = { tab: "resolved", per_page: 5 };
