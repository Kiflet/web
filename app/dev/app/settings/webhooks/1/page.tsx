import { WebhookPage } from "@/components/settings/webhook-page";
import { refuse } from "../../../../refuse";
import { base, now } from "../../../../samples";
import { secret } from "./actions";
import { deliveries, webhook, webhooks } from "../../../../settings-samples";

export default function Page() {
  return (
    <WebhookPage
      webhook={webhook}
      events={webhooks.events}
      deliveries={deliveries}
      actions={{
        save: refuse,
        test: refuse,
        pause: refuse,
        resume: refuse,
        secret,
        newSecret: refuse,
        remove: refuse,
        resend: refuse,
      }}
      now={now}
      timeZone="Africa/Addis_Ababa"
      base={base}
    />
  );
}
