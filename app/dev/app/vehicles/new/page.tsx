import { VehicleForm } from "@/components/fleet/vehicle-form";
import { PageHead } from "@/components/ui/panel";
import { refuse } from "../../../refuse";
import { base, vehicleTypes } from "../../../samples";

export default function Page() {
  return (
    <>
      <PageHead title="Add a vehicle" />
      <VehicleForm
        action={refuse}
        once="once"
        types={vehicleTypes}
        back={`${base}/vehicles`}
      />
    </>
  );
}
