import { HelpPage } from "@/components/help/help-page";
import { base, now, questions } from "../../samples";

export default function Page() {
  return (
    <HelpPage
      support={{
        phone: "+251 11 000 0000",
        telegram: "kiflet_support",
        email: "support@kiflet.et",
        hours: "Mon to Sat, 08:00 to 18:00",
        driver_app_url: "https://app.kiflet.et/driver",
        sms_number: "6060",
      }}
      questions={questions}
      now={now}
      base={base}
    />
  );
}
