import type { Going } from "@/components/road/truck";

// How a load is doing, as its truck is drawn. One whose driver says it is held up is
// late, though its time hasn't come.
export const goingOf = ({
  status,
  late,
}: {
  status: { code: string };
  late: boolean;
}): Going =>
  status.code === "issue" ? "issue" : late || status.code === "delayed" ? "late" : "ok";
