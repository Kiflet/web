import type { Coded } from "@/components/ui/status";

// How much a load matters, when it isn't as any other.
export function Priority({ code, label }: Coded) {
  if (code === "normal") return null;
  return <span className={`priority priority-${code}`}>{label}</span>;
}
