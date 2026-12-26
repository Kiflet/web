import { randomUUID } from "node:crypto";

import type { Metadata } from "next";

import { MessagePage } from "@/components/drivers/message-page";
import { answer } from "@/lib/api/answer";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { message } from "../actions";

export const metadata: Metadata = { title: "Message drivers" };

export default async function Page() {
  const [broadcasts, me] = await Promise.all([answer(api().GET("/broadcasts")), getMe()]);
  if (broadcasts.refusal) return refused(broadcasts.refusal);
  if (me.refusal) return refused(me.refusal);
  return (
    <MessagePage
      broadcasts={broadcasts.data}
      action={message}
      once={randomUUID()}
      now={new Date()}
      timeZone={me.data.time_zone}
      base="/app"
    />
  );
}
