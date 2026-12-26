import type { Metadata } from "next";

import { answer } from "@/lib/api/answer";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { tiles } from "@/lib/map/tiles";
import { anonymise, remind, reset, setActive } from "../actions";
import { LiveDriver } from "../live";

export const metadata: Metadata = { title: "A driver" };

export default async function Page({ params }: PageProps<"/app/drivers/[id]">) {
  const { id } = await params;
  const [driver, support, me] = await Promise.all([
    answer(api().GET("/drivers/{id}", { params: { path: { id } } })),
    answer(api().GET("/support")),
    getMe(),
  ]);
  if (driver.refusal) return refused(driver.refusal);
  if (support.refusal) return refused(support.refusal);
  if (me.refusal) return refused(me.refusal);
  return (
    <LiveDriver
      driver={driver.data}
      asOf={new Date().getTime()}
      timeZone={me.data.time_zone}
      appAddress={support.data.driver_app_url}
      smsNumber={support.data.sms_number}
      tiles={tiles()}
      actions={{ reset, setActive, anonymise, remind }}
      base="/app"
    />
  );
}
