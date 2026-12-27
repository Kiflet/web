import type { Metadata } from "next";

import { CompanySettings } from "@/components/settings/company";
import { answer } from "@/lib/api/answer";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { saveCompany } from "./actions";

export const metadata: Metadata = { title: "Settings" };

export default async function Page() {
  const { data, refusal, version } = await answer(api().GET("/settings"));
  if (refusal) return refused(refusal);
  return (
    <CompanySettings settings={data} version={version} save={saveCompany} base="/app" />
  );
}
