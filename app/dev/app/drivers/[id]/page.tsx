import { DriverPage } from "@/components/drivers/driver-page";
import { tiles } from "@/lib/map/tiles";
import { refuse } from "../../../refuse";
import { base, now, oneDriver } from "../../../samples";
import { reset } from "../actions";

export default async function Page({ params }: PageProps<"/dev/app/drivers/[id]">) {
  const { id } = await params;
  // One who left before they ever signed in.
  const gone = {
    ...oneDriver,
    active: false,
    group: { code: "inactive", label: "Deactivated" },
    app: null,
    position: null,
    recent_shipments: [],
    reports: [],
    actions: ["edit", "reactivate", "anonymise"],
  };
  return (
    <DriverPage
      driver={id === "gone" ? gone : oneDriver}
      now={now}
      timeZone="Africa/Addis_Ababa"
      appAddress="https://app.kiflet.example/driver"
      smsNumber="8765"
      tiles={tiles()}
      actions={{ reset, setActive: refuse, anonymise: refuse, remind: refuse }}
      base={base}
    />
  );
}
