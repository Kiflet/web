import { VehiclesPage } from "@/components/fleet/vehicles-page";
import { base, fleet } from "../../samples";

export default function Page() {
  return <VehiclesPage fleet={fleet} base={base} />;
}
