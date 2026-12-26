import { VehiclesPage } from "@/components/fleet/vehicles-page";
import { base, fleet } from "../../../samples";

// A company's first day.
export default function Page() {
  return (
    <VehiclesPage
      fleet={{
        ...fleet,
        tabs: fleet.tabs.map((tab) => ({ ...tab, count: 0 })),
        capacity_kg: 0,
        papers_due: [],
        vehicles: [],
        total: 0,
      }}
      base={base}
    />
  );
}
