import { notFound } from "next/navigation";

import { Confirm } from "@/components/public/confirm";
import { deliveries, now } from "../../samples";

export default async function Page({ params }: PageProps<"/dev/confirm/[state]">) {
  const { state } = await params;
  const delivery = Object.hasOwn(deliveries, state) ? deliveries[state] : undefined;
  if (!delivery) notFound();
  return <Confirm delivery={delivery} now={now} />;
}
