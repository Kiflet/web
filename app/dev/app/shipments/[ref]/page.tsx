import { ShipmentPage } from "@/components/shipments/shipment-page";
import { base, detail, detailViews, now, Sketch } from "../../../samples";

export default function Page() {
  return (
    <ShipmentPage
      shipment={detail}
      views={detailViews}
      map={
        <Sketch label="The way from Djibouti to Addis Ababa, with the truck near Awash" />
      }
      now={now}
      base={base}
    />
  );
}
