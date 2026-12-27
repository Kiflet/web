import { tiles } from "@/lib/map/tiles";
import { booking, estimate } from "../../../../samples";
import { SampleBooking } from "../form";

// One the API sent back, heavier than the truck carries.
export default function Page() {
  const values = { ...booking, cargo_weight: "21500" };
  return (
    <SampleBooking
      values={values}
      estimated={estimate}
      tiles={tiles()}
      start={{
        fields: {
          customer_phone: "Enter an Ethiopian mobile number, like 0912345678.",
          consignee_phone: "That is the customer's number.",
        },
        typed: values,
      }}
    />
  );
}
