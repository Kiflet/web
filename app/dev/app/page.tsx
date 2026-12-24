import { Overview } from "@/components/overview/overview";
import { base, now, overview } from "../samples";

export default function Page() {
  return <Overview data={overview} now={now} base={base} />;
}
