import { Waybill } from "@/components/shipments/waybill";
import { base, now } from "../../../../samples";
import { waybill } from "../../../../shipment-samples";

export default function Page() {
  return (
    <Waybill waybill={waybill} now={now} timeZone="Africa/Addis_Ababa" base={base} />
  );
}
