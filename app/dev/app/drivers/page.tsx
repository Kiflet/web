import { DriverList } from "@/components/drivers/driver-list";
import { base, drivers, driverViews, now } from "../../samples";

export default function Page() {
  return (
    <DriverList
      title="17 of 20 drivers on duty"
      views={driverViews}
      drivers={drivers}
      now={now}
      base={base}
    />
  );
}
