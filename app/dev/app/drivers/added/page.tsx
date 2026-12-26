import { AddDriver } from "@/components/drivers/driver-form";
import { base, driverOptions, pin } from "../../../samples";
import { reset } from "../actions";

export default function Page() {
  return (
    <AddDriver
      action={reset}
      once="once"
      options={driverOptions}
      base={base}
      start={{ typed: { full_name: "Yonas Tadesse" }, credential: pin }}
    />
  );
}
