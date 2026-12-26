import { MessagePage } from "@/components/drivers/message-page";
import { refuse } from "../../../refuse";
import { base, broadcasts, now } from "../../../samples";

export default function Page() {
  return (
    <MessagePage
      broadcasts={broadcasts}
      action={refuse}
      once="once"
      now={now}
      timeZone="Africa/Addis_Ababa"
      base={base}
    />
  );
}
