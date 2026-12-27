import { PlatformAuditPage } from "@/components/platform/audit";
import { base, companies, log } from "../../platform-samples";
import { now } from "../../samples";

export default function Page() {
  return (
    <PlatformAuditPage
      log={log}
      companies={companies.companies}
      chosen={{ company: "1", from: "tomorrow" }}
      problem={{ from: "Write the day as 2026-11-20." }}
      older={false}
      now={now}
      timeZone="Africa/Addis_Ababa"
      base={base}
    />
  );
}
