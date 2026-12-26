import { ReportsPage } from "@/components/reports/reports-page";
import { base, report } from "../../../samples";

// A company's first day.
export default function Page() {
  return (
    <ReportsPage
      report={{
        ...report,
        summary: {
          booked: 0,
          delivered: 0,
          on_time: 0,
          with_due_time: 0,
          on_time_rate: null,
          average_transit_hours: null,
          with_proof: 0,
          issues: 0,
          cancelled: 0,
        },
        periods: report.periods.map((period) => ({
          ...period,
          delivered: 0,
          on_time: 0,
        })),
        drivers: [],
        routes: [],
        customers: [],
        cancellations: [],
      }}
      chosen={{}}
      timeZone="Africa/Addis_Ababa"
      base={base}
    />
  );
}
