import { ShipmentList } from "@/components/shipments/shipment-list";
import { base, now, shipments, shipmentViews } from "../../samples";

export default function Page() {
  return (
    <ShipmentList
      views={shipmentViews}
      shipments={shipments}
      total={14}
      now={now}
      base={base}
    />
  );
}
