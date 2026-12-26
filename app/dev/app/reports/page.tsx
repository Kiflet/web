import { ReportsPage } from "@/components/reports/reports-page";
import { base, report } from "../../samples";

export default function Page() {
  return (
    <ReportsPage
      report={report}
      chosen={{ from: report.from, to: report.to, origin: "Djibouti" }}
      timeZone="Africa/Addis_Ababa"
      base={base}
    />
  );
}
