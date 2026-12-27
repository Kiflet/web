import { MessageSettings } from "@/components/settings/messages";
import { refuse } from "../../../refuse";
import { base } from "../../../samples";
import { settings } from "../../../settings-samples";

export default function Page() {
  return <MessageSettings settings={settings} save={refuse} base={base} />;
}
