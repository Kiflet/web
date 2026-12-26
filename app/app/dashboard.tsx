"use client";

import type { Schema } from "@kiflet/api";
import { QueryClientProvider, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";

import { LiveUpdates } from "@/components/live/live-updates";
import { AppShell } from "@/components/shell/app-shell";
import type { Resend } from "@/components/shell/notices";
import { Toasts } from "@/components/ui/toasts";
import { dashboardQueries, fetched } from "@/lib/api/browser";
import { frame } from "@/lib/frame";

interface Props {
  me: Schema<"Me">;
  // When the server asked for it.
  asOf: number;
  resend: Resend;
  children: ReactNode;
}

function Shell({ me, asOf, resend, children }: Props) {
  const queries = useQueryClient();
  // Drawn again by the server, as when they changed their name.
  useEffect(() => {
    queries.setQueryData(["me"], me, { updatedAt: asOf });
  }, [queries, me, asOf]);
  const { data, dataUpdatedAt } = useQuery({
    queryKey: ["me"],
    queryFn: () => fetched((api) => api.GET("/me")),
    initialData: me,
    initialDataUpdatedAt: asOf,
  });
  return (
    <AppShell frame={frame(data, new Date(dataUpdatedAt))} resend={resend}>
      {children}
    </AppShell>
  );
}

// The frame of the dashboard, kept up to date while it is open.
export function Dashboard(props: Props) {
  const [queries] = useState(dashboardQueries);
  const { me } = props;
  return (
    <QueryClientProvider client={queries}>
      <Toasts>
        <Shell {...props} />
        {/* The operator works for no company, whose changes these are. */}
        {me.company && !me.must_change_password && <LiveUpdates />}
      </Toasts>
    </QueryClientProvider>
  );
}
