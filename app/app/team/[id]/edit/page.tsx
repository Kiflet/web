import type { Metadata } from "next";

import { EditMember } from "@/components/team/person-form";
import { answer } from "@/lib/api/answer";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { save } from "../../actions";

export const metadata: Metadata = { title: "Edit a team member" };

export default async function Page({ params }: PageProps<"/app/team/[id]/edit">) {
  const { id } = await params;
  const [member, team] = await Promise.all([
    answer(api().GET("/team/{id}", { params: { path: { id } } })),
    answer(api().GET("/team")),
  ]);
  if (member.refusal) return refused(member.refusal);
  if (team.refusal) return refused(team.refusal);
  return (
    <EditMember
      action={save.bind(null, id)}
      member={member.data}
      version={member.version ?? ""}
      roles={team.data.roles}
      base="/app"
    />
  );
}
