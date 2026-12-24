import { ShipmentPage } from "@/components/shipments/shipment-page";
import { base, detail, detailViews, now, Sketch } from "../../../samples";

const way = {
  label: "The way from Djibouti to Addis Ababa, with the truck near Awash",
  silentFrom: ["Mille"],
};

export default function Page() {
  return (
    <ShipmentPage
      shipment={detail}
      views={detailViews}
      // Drawn for each width: one picture made smaller can't be read.
      map={
        <>
          <div className="max-sm:hidden">
            <Sketch {...way} />
          </div>
          <div className="sm:hidden">
            <Sketch narrow {...way} />
          </div>
        </>
      }
      now={now}
      base={base}
    />
  );
}
