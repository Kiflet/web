import { randomUUID } from "node:crypto";

import type { Metadata } from "next";

import { AddDriver } from "@/components/drivers/driver-form";
import { answer } from "@/lib/api/answer";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { add } from "../actions";

export const metadata: Metadata = { title: "Add a driver" };

export default async function Page() {
  const { data, refusal } = await answer(api().GET("/drivers/options"));
  if (refusal) return refused(refusal);
  return <AddDriver action={add} once={randomUUID()} options={data} base="/app" />;
}
