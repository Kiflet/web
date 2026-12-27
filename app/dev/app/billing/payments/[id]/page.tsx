import { PaymentPage } from "@/components/billing/payment";
import { payments } from "../../../../billing-samples";
import { base } from "../../../../samples";

export default async function Page({
  params,
}: PageProps<"/dev/app/billing/payments/[id]">) {
  return (
    <PaymentPage payment={payments[(await params).id] ?? payments.paid!} base={base} />
  );
}
