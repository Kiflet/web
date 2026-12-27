import { PlatformBillingPage } from "@/components/platform/billing";
import { base, billing } from "../../platform-samples";
import { refuse } from "../../refuse";
import { now } from "../../samples";

export default function Page() {
  return (
    <PlatformBillingPage
      billing={billing}
      refunded={refuse}
      now={now}
      timeZone="Africa/Addis_Ababa"
      base={base}
    />
  );
}
