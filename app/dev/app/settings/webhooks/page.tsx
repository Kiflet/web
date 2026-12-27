import { WebhooksPage } from "@/components/settings/webhooks";
import { refuse } from "../../../refuse";
import { base, now } from "../../../samples";
import { webhooks } from "../../../settings-samples";

export default function Page() {
  return <WebhooksPage webhooks={webhooks} add={refuse} once="1" now={now} base={base} />;
}
