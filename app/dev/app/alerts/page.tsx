import { AlertsPage } from "@/components/alerts/alerts-page";
import { alerts } from "../../overview-samples";
import { alertViews, base, now, rules } from "../../samples";

export default function Page() {
  return (
    <AlertsPage
      title="3 things need you"
      views={alertViews}
      alerts={alerts}
      rules={rules}
      now={now}
      base={base}
    />
  );
}
