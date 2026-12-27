import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { answer } from "@/lib/api/answer";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { COLUMNS_COOKIE, PER_PAGE, shipmentQuery } from "@/lib/shipments";
import { assignMany, removeView, saveView } from "./actions";
import { LiveBoard } from "./live";

export const metadata: Metadata = { title: "Shipments" };

export default async function Page({ searchParams }: PageProps<"/app/shipments">) {
  const query = shipmentQuery(await searchParams);
  const [board, filters, views, options, me, jar] = await Promise.all([
    answer(
      api().GET("/shipments/board", {
        params: { query: { ...query, per_page: PER_PAGE } },
      }),
    ),
    answer(api().GET("/shipments/filters")),
    answer(api().GET("/views")),
    // Several are given to a driver together where they wait for one.
    query.tab === "pending" ? answer(api().GET("/shipments/options")) : undefined,
    getMe(),
    cookies(),
  ]);
  if (board.refusal) {
    // An address from before a filter's name was removed, or typed by hand.
    if (board.refusal.status === 400 && Object.keys(query).length > 0)
      redirect("/app/shipments");
    return refused(board.refusal);
  }
  if (filters.refusal) return refused(filters.refusal);
  if (views.refusal) return refused(views.refusal);
  if (me.refusal) return refused(me.refusal);
  const canAssign = board.data.actions.includes("assign");
  return (
    <LiveBoard
      board={board.data}
      asOf={new Date().getTime()}
      query={query}
      filters={filters.data}
      views={views.data.views}
      viewActions={{ save: saveView, remove: removeView }}
      options={canAssign ? options?.data : undefined}
      assign={assignMany}
      hiddenColumns={jar.get(COLUMNS_COOKIE)?.value.split(".") ?? []}
      timeZone={me.data.time_zone}
      base="/app"
    />
  );
}
