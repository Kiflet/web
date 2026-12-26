import type { Metadata } from "next";

import { TeamPage } from "@/components/team/team-page";
import { answer } from "@/lib/api/answer";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { anonymise, reset, setActive } from "./actions";

export const metadata: Metadata = { title: "Team" };

export default async function Page({ searchParams }: PageProps<"/app/team">) {
  const asked = (await searchParams).q;
  const search = typeof asked === "string" ? asked.trim() : "";
  const [team, me] = await Promise.all([
    answer(api().GET("/team", { params: { query: { q: search || undefined } } })),
    getMe(),
  ]);
  if (team.refusal) return refused(team.refusal);
  if (me.refusal) return refused(me.refusal);
  return (
    <TeamPage
      team={team.data}
      company={me.data.company?.name ?? ""}
      search={search}
      now={new Date()}
      timeZone={me.data.time_zone}
      actions={{ reset, setActive, anonymise }}
      base="/app"
    />
  );
}
