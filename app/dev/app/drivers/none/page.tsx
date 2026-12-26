import { RosterPage } from "@/components/drivers/roster-page";
import { refuse } from "../../../refuse";
import { base, now, roster } from "../../../samples";

// A company's first day.
export default function Page() {
  return (
    <RosterPage
      roster={{
        ...roster,
        tabs: roster.tabs.map((tab) => ({ ...tab, count: 0 })),
        places: { ...roster.places, used: 0 },
        licences_due: [],
        drivers: [],
        page: 1,
        total: 0,
      }}
      now={now}
      remind={refuse}
      base={base}
    />
  );
}
