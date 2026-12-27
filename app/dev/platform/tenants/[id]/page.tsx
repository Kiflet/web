import { CompanyPage } from "@/components/platform/company";
import { base, companyPages } from "../../../platform-samples";
import { refuse } from "../../../refuse";
import { now } from "../../../samples";

export default async function Page({ params }: PageProps<"/dev/platform/tenants/[id]">) {
  return (
    <CompanyPage
      company={companyPages[(await params).id] ?? companyPages["1"]!}
      actions={{
        extend: refuse,
        offer: refuse,
        withdraw: refuse,
        suspend: refuse,
        restore: refuse,
        remove: refuse,
      }}
      once="1"
      now={now}
      timeZone="Africa/Addis_Ababa"
      base={base}
    />
  );
}
