import { HealthPage } from "@/components/platform/health";
import { base, healths } from "../../platform-samples";
import { now } from "../../samples";

export default async function Page({ searchParams }: PageProps<"/dev/platform/health">) {
  const { show } = await searchParams;
  return (
    <HealthPage health={healths[String(show)] ?? healths.well!} now={now} base={base} />
  );
}
