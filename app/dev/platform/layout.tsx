import type { ReactNode } from "react";

import { SampleFrame } from "../frame";
import { operator } from "../samples";

export default function SampleShell({ children }: { children: ReactNode }) {
  return <SampleFrame of={operator}>{children}</SampleFrame>;
}
