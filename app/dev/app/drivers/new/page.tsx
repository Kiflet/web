import { AddDriver } from "@/components/drivers/driver-form";
import { base, driverOptions } from "../../../samples";
import { reset } from "../actions";

export default function Page() {
  return <AddDriver action={reset} once="once" options={driverOptions} base={base} />;
}
