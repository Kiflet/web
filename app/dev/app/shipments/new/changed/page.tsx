import { tiles } from "@/lib/map/tiles";
import { booking, bookedShipment, estimate } from "../../../../samples";
import { SampleBooking } from "../form";

// An edit of one that someone else changed meanwhile.
export default function Page() {
  return (
    <SampleBooking
      values={{ ...booking, driver_id: undefined }}
      editing={{ shipment: bookedShipment, version: '"3"', estimated: true }}
      estimated={estimate}
      tiles={tiles()}
      start={{
        problem: "This shipment changed while you were editing it.",
        typed: booking,
        now: {
          destination_address: "Industrial park, gate 2",
          planned_pickup: "2026-12-25T07:30",
          priority: "urgent",
          destination_lat: "",
        },
        version: '"4"',
      }}
    />
  );
}
