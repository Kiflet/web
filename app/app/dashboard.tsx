"use client";

import type { Schema } from "@kiflet/api";
import { QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

import { LiveUpdates } from "@/components/live/live-updates";
import { AppShell } from "@/components/shell/app-shell";
import type { Resend } from "@/components/shell/notices";
import { Toasts } from "@/components/ui/toasts";
import { dashboardQueries } from "@/lib/api/browser";
import { frame } from "@/lib/frame";
import { useLive } from "@/lib/live/use-live";

interface Props {
  me: Schema<"Me">;
  // When the server asked for it.
  asOf: number;
  resend: Resend;
  children: ReactNode;
}

function Shell({ me, asOf, resend, children }: Props) {
  const { data, now } = useLive(["me"], (api) => api.GET("/me"), me, asOf, {
    // The live socket is a company's: the operator's count of questions is asked for.
    every: ({ company }) => company === null && 60_000,
  });
  return (
    <AppShell frame={frame(data, now)} resend={resend}>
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
