import { randomUUID } from "node:crypto";

import type { Metadata } from "next";

import { Ask } from "@/components/help/ask";
import { Back, PageHead } from "@/components/ui/panel";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { ask } from "../actions";

export const metadata: Metadata = { title: "Ask a question" };

export default async function Page({ searchParams }: PageProps<"/app/help/new">) {
  const { subject } = await searchParams;
  const { data, refusal } = await getMe();
  if (refusal) return refused(refusal);
  const { email } = data.person;
  return (
    <>
      <PageHead
        back={<Back href="/app/help">Help</Back>}
        title="Ask a question"
        about={`We answer here${email && `, and email the answer to ${email}`}.`}
      />
      <Ask
        action={ask}
        once={randomUUID()}
        subject={typeof subject === "string" ? subject : undefined}
        back="/app/help"
      />
    </>
  );
}
