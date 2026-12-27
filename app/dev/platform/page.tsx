import { CompaniesPage } from "@/components/platform/companies";
import { base, companies } from "../platform-samples";
import { now } from "../samples";

export default function Page() {
  return (
    <CompaniesPage list={companies} now={now} timeZone="Africa/Addis_Ababa" base={base} />
  );
}
