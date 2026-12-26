import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { FindShipments } from "@/components/public/find-shipments";
import { findShipments } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("phone"))("title") };
}

// ?expired says why someone who had their loads open is asked again.
export default async function Page({ searchParams }: PageProps<"/track/phone">) {
  const expired = (await searchParams).expired !== undefined;
  return <FindShipments action={findShipments} expired={expired} />;
}
