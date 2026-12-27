import type { Schema } from "@kiflet/api";

import { count } from "@/lib/format/numbers";

// How a driver stands, beside their name in a choice: why they can't be given a load,
// or how many they have.
export const driverStands = ({
  active_loads: n,
  disabled_reason,
}: Schema<"DriverChoice">) =>
  disabled_reason?.label ??
  (n === 0 ? "free" : `${count(n)} active ${n === 1 ? "load" : "loads"}`);
