import { InvoicePage } from "@/components/billing/invoice";
import { invoices } from "../../../../billing-samples";
import { refuse } from "../../../../refuse";
import { base, now } from "../../../../samples";

export default async function Page({
  params,
}: PageProps<"/dev/app/billing/invoices/[id]">) {
  return (
    <InvoicePage
      invoice={invoices[(await params).id] ?? invoices.open!}
      pay={refuse}
      resend={refuse}
      now={now}
      timeZone="Africa/Addis_Ababa"
      base={base}
    />
  );
}
