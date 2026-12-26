import { randomUUID } from "node:crypto";

import type { Metadata } from "next";

import { InviteForm } from "@/components/team/person-form";
import { answer } from "@/lib/api/answer";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { invite } from "../actions";

export const metadata: Metadata = { title: "Invite someone" };

export default async function Page() {
  const { data, refusal } = await answer(api().GET("/team"));
  if (refusal) return refused(refusal);
  return (
    <InviteForm action={invite} once={randomUUID()} roles={data.roles} base="/app" />
  );
}
