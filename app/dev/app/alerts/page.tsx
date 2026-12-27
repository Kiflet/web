import { AlertsPage } from "@/components/alerts/alerts-page";
import { RulesPanel } from "@/components/alerts/rules";
import { alertList, alertRules, resolvedToday } from "../../overview-samples";
import { refuse } from "../../refuse";
import { base, now } from "../../samples";

export default async function Page({ searchParams }: PageProps<"/dev/app/alerts">) {
  const { show } = await searchParams;
  const calm = show === "none";
  return (
    <AlertsPage
      list={alertList(calm ? { alerts: [] } : {})}
      resolved={calm ? [] : resolvedToday}
      query={{}}
      resolve={refuse}
      canChoose={!calm}
      rules={
        <RulesPanel
          rules={calm ? { ...alertRules, actions: [] } : alertRules}
          save={refuse}
        />
      }
      now={now}
      base={base}
    />
  );
}
