import { Booking } from "@/components/shipments/booking";
import { base, booking, choices } from "../../../samples";

export default function Page() {
  return <Booking {...booking} drivers={choices} chosen="ruth" base={base} />;
}
