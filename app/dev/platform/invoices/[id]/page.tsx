import { PlatformInvoicePage } from "@/components/platform/invoice";
import { base, invoice } from "../../../platform-samples";
import { refuse } from "../../../refuse";
import { now } from "../../../samples";

export default function Page() {
  return (
    <PlatformInvoicePage
      invoice={invoice}
      paid={refuse}
      cancel={refuse}
      once="1"
      now={now}
      timeZone="Africa/Addis_Ababa"
      base={base}
    />
  );
}
