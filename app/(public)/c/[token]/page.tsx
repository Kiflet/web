import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { Confirm } from "@/components/public/confirm";
import { LinkGone } from "@/components/public/link-gone";
import { getDelivery } from "@/lib/api/customer";
import { refused } from "@/lib/api/refused";
import { confirmDelivery, reportProblem } from "./actions";
import { toDelivery } from "./view";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("confirm"))("title"), robots: { index: false } };
}

export default async function Page({ params }: PageProps<"/c/[token]">) {
  const { token } = await params;
  const { data, refusal } = await getDelivery(token);
  if (refusal) return refused(refusal, <LinkGone />);
  return (
    <Confirm
      delivery={toDelivery(token, data)}
      confirm={confirmDelivery.bind(null, token)}
      report={reportProblem.bind(null, token)}
      now={new Date()}
    />
  );
}
