import { RosterPage } from "@/components/drivers/roster-page";
import { refuse } from "../../refuse";
import { base, now, roster } from "../../samples";

export default function Page() {
  return <RosterPage roster={roster} now={now} remind={refuse} base={base} />;
}
