import type { Metadata } from "next";
import { cookies } from "next/headers";

import { answer } from "@/lib/api/answer";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { tiles } from "@/lib/map/tiles";
import { FLEET_COOKIE } from "@/lib/overview";
import { LiveOverview } from "./live-overview";

export const metadata: Metadata = { title: "Overview" };

export default async function Page({ searchParams }: PageProps<"/app">) {
  const { board } = await searchParams;
  const query = { board: typeof board === "string" && board ? board : undefined };
  const [overview, fleet, me, jar] = await Promise.all([
    answer(api().GET("/overview", { params: { query } })),
    answer(api().GET("/map/fleet")),
    getMe(),
    cookies(),
  ]);
  if (overview.refusal) return refused(overview.refusal);
  if (fleet.refusal) return refused(fleet.refusal);
  if (me.refusal) return refused(me.refusal);
  return (
    <LiveOverview
      overview={overview.data}
      fleet={fleet.data}
      board={query.board}
      asOf={new Date().getTime()}
      view={jar.get(FLEET_COOKIE)?.value === "map" ? "map" : "road"}
      tiles={tiles()}
      timeZone={me.data.time_zone}
    />
  );
}
