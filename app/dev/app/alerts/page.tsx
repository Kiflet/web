import { AlertsPage } from "@/components/alerts/alerts-page";
import { alerts, alertViews, base, rules } from "../../samples";

export default function Page() {
  return (
    <AlertsPage
      title="3 things need you"
      views={alertViews}
      alerts={alerts}
      rules={rules}
      base={base}
    />
  );
}
