import type { Metadata } from "next";
import { randomUUID } from "node:crypto";
import { cache } from "react";

import { answer, type Answer, type Refusal } from "@/lib/api/answer";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { tiles } from "@/lib/map/tiles";
import { part } from "@/lib/path";
import { TABS, type Tab } from "@/lib/shipments";
import { LiveShipment, type Shown } from "./live";

// Asked for once by the page and its title.
const overviewOf = cache((ref: string) =>
  answer(api().GET("/shipments/{ref}/overview", { params: { path: { ref } } })),
);

export async function generateMetadata({
  params,
}: PageProps<"/app/shipments/[id]">): Promise<Metadata> {
  const { data } = await overviewOf(part((await params).id));
  return { title: data?.shipment.tracking_number ?? "A shipment" };
}

type Loaded = { shown: Shown; refusal?: undefined } | { refusal: Refusal };

const failed = (...answers: Answer<unknown>[]) =>
  answers.find(({ refusal }) => refusal)?.refusal;

// What only this tab shows.
async function load(ref: string, tab: Tab): Promise<Loaded> {
  const params = { path: { ref } };
  const timeline = () => answer(api().GET("/shipments/{ref}/timeline", { params }));
  switch (tab) {
    case "activity": {
      const [history, positions] = await Promise.all([
        timeline(),
        answer(api().GET("/shipments/{ref}/positions", { params })),
      ]);
      if (history.data && positions.data)
        return { shown: { tab, timeline: history.data, positions: positions.data } };
      return { refusal: failed(history, positions)! };
    }
    case "documents": {
      const { data, refusal } = await answer(
        api().GET("/shipments/{ref}/documents", { params }),
      );
      return refusal ? { refusal } : { shown: { tab, kept: data } };
    }
    case "charges": {
      const { data, refusal } = await answer(
        api().GET("/shipments/{ref}/charges", { params }),
      );
      return refusal ? { refusal } : { shown: { tab, charges: data } };
    }
    case "overview": {
      const [history, trail] = await Promise.all([
        timeline(),
        answer(api().GET("/shipments/{ref}/trail", { params })),
      ]);
      if (history.data && trail.data)
        return { shown: { tab, timeline: history.data, trail: trail.data } };
      return { refusal: failed(history, trail)! };
    }
  }
}

export default async function Page({
  params,
  searchParams,
}: PageProps<"/app/shipments/[id]">) {
  const ref = part((await params).id);
  const asked = (await searchParams).tab;
  const tab = TABS.find((tab) => tab === asked) ?? "overview";
  const [overview, loaded, options, me] = await Promise.all([
    overviewOf(ref),
    load(ref, tab),
    answer(api().GET("/shipments/options")),
    getMe(),
  ]);
  if (overview.refusal) return refused(overview.refusal);
  if (loaded.refusal) return refused(loaded.refusal);
  if (options.refusal) return refused(options.refusal);
  if (me.refusal) return refused(me.refusal);
  const { drivers, vehicles } = options.data;
  return (
    <LiveShipment
      // Another shipment, or another of its tabs, starts anew.
      key={`${overview.data.shipment.id} ${tab}`}
      overview={overview.data}
      shown={loaded.shown}
      options={{ drivers, vehicles }}
      asOf={new Date().getTime()}
      timeZone={me.data.time_zone}
      tiles={tiles()}
      once={randomUUID()}
    />
  );
}
