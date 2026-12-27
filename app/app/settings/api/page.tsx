import { randomUUID } from "node:crypto";

import type { Metadata } from "next";

import { ApiKeysPage } from "@/components/settings/api-keys";
import { answer } from "@/lib/api/answer";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { makeKey, revokeKey } from "../actions";

export const metadata: Metadata = { title: "API keys" };

export default async function Page() {
  const [keys, me] = await Promise.all([answer(api().GET("/api-keys")), getMe()]);
  if (keys.refusal) return refused(keys.refusal);
  if (me.refusal) return refused(me.refusal);
  return (
    <ApiKeysPage
      keys={keys.data}
      make={makeKey}
      revoke={revokeKey}
      once={randomUUID()}
      now={new Date()}
      timeZone={me.data.time_zone}
      base="/app"
    />
  );
}
