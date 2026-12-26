import type { Metadata } from "next";

import { HelpPage } from "@/components/help/help-page";
import { answer } from "@/lib/api/answer";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";

export const metadata: Metadata = { title: "Help" };

export default async function Page() {
  const [support, questions] = await Promise.all([
    answer(api().GET("/support")),
    answer(api().GET("/tickets")),
  ]);
  if (support.refusal) return refused(support.refusal);
  if (questions.refusal) return refused(questions.refusal);
  return (
    <HelpPage
      support={support.data}
      questions={questions.data.tickets}
      now={new Date()}
      base="/app"
    />
  );
}
