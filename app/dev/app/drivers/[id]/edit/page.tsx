import { EditDriver } from "@/components/drivers/driver-form";
import { refuse } from "../../../../refuse";
import { base, driverOptions, oneDriver } from "../../../../samples";

// Their usual vehicle is out of service, so it isn't among the choices.
export default function Page() {
  return (
    <EditDriver
      action={refuse}
      driver={oneDriver}
      version="1"
      options={driverOptions}
      base={base}
    />
  );
}
