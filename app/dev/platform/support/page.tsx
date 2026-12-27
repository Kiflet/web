import { SupportPage } from "@/components/platform/support";
import { base, inbox } from "../../platform-samples";
import { now } from "../../samples";

export default function Page() {
  return <SupportPage inbox={inbox} now={now} base={base} />;
}
