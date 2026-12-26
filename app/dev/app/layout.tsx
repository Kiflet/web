import type { ReactNode } from "react";

import { SampleFrame } from "../frame";

export default function SampleShell({ children }: { children: ReactNode }) {
  return <SampleFrame>{children}</SampleFrame>;
}
