import { AuditLog } from "@/components/audit/audit-log";
import { auditEntries, base, now } from "../../samples";

export default function Page() {
  return (
    <AuditLog
      entries={auditEntries}
      next="older"
      older
      now={now}
      timeZone="Africa/Addis_Ababa"
      base={base}
    />
  );
}
