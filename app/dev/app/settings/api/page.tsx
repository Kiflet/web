import { ApiKeysPage } from "@/components/settings/api-keys";
import { refuse } from "../../../refuse";
import { base, now } from "../../../samples";
import { apiKeys } from "../../../settings-samples";

export default async function Page({ searchParams }: PageProps<"/dev/app/settings/api">) {
  const made = (await searchParams).show === "made";
  return (
    <ApiKeysPage
      keys={apiKeys}
      make={refuse}
      revoke={refuse}
      once="1"
      now={now}
      timeZone="Africa/Addis_Ababa"
      base={base}
      start={
        made
          ? { made: { api_key: apiKeys.keys[1]!, secret: "a-sample-that-opens-nothing" } }
          : {}
      }
    />
  );
}
