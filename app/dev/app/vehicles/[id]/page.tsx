import { VehiclePage } from "@/components/fleet/vehicle-page";
import { base, oneVehicle } from "../../../samples";

export default function Page() {
  return <VehiclePage vehicle={oneVehicle} timeZone="Africa/Addis_Ababa" base={base} />;
}
