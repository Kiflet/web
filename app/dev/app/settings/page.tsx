import { CompanySettings } from "@/components/settings/company";
import { refuse } from "../../refuse";
import { base } from "../../samples";
import { settings } from "../../settings-samples";

export default function Page() {
  return <CompanySettings settings={settings} save={refuse} base={base} />;
}
