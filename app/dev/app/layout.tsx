import type { ReactNode } from "react";

import { AppShell } from "@/components/shell/app-shell";
import { alerts, base, person } from "../samples";

export default function SampleShell({ children }: { children: ReactNode }) {
  return (
    <AppShell person={person} alerts={alerts.length} base={base}>
      {children}
    </AppShell>
  );
}
