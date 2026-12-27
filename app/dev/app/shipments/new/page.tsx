import { tiles } from "@/lib/map/tiles";
import { shipmentOptions } from "../../../samples";
import { SampleBooking } from "./form";

export default function Page() {
  return (
    <SampleBooking
      values={{ origin_city: shipmentOptions.office_town }}
      tiles={tiles()}
    />
  );
}
