import { SmsLogPage } from "@/components/settings/sms-log";
import { refuse } from "../../../refuse";
import { base, now } from "../../../samples";
import { smsLog } from "../../../settings-samples";

export default function Page() {
  return (
    <SmsLogPage
      log={smsLog}
      simulate={refuse}
      now={now}
      timeZone="Africa/Addis_Ababa"
      base={base}
    />
  );
}
