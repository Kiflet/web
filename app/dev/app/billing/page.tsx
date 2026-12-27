import { BillingPage } from "@/components/billing/billing-page";
import { billings } from "../../billing-samples";
import { refuse } from "../../refuse";
import { base, now } from "../../samples";

export default async function Page({ searchParams }: PageProps<"/dev/app/billing">) {
  const { show } = await searchParams;
  return (
    <BillingPage
      billing={billings[String(show)] ?? billings.active!}
      actions={{ choose: refuse, stop: refuse, resume: refuse }}
      now={now}
      timeZone="Africa/Addis_Ababa"
      base={base}
    />
  );
}
