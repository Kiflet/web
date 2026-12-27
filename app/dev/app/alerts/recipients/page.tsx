import { Recipients } from "@/components/alerts/recipients";
import { recipients } from "../../../overview-samples";
import { refuse } from "../../../refuse";
import { base } from "../../../samples";

export default function Page() {
  return <Recipients {...recipients} save={refuse} base={base} />;
}
