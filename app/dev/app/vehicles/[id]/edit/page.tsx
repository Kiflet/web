import { VehicleForm } from "@/components/fleet/vehicle-form";
import { PageHead } from "@/components/ui/panel";
import { refuse } from "../../../../refuse";
import { base, oneVehicle, vehicleTypes } from "../../../../samples";

export default function Page() {
  return (
    <>
      <PageHead title={`Edit ${oneVehicle.plate}`} />
      <VehicleForm
        action={refuse}
        vehicle={oneVehicle}
        version="1"
        types={vehicleTypes}
        back={`${base}/vehicles/1`}
      />
    </>
  );
}
