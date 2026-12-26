import { notFound } from "next/navigation";

import { Question } from "@/components/help/question";
import type { FormState } from "@/lib/form";
import { base, now, questions } from "../../../samples";

async function refuse(): Promise<FormState> {
  "use server";
  return { problem: "This page shows sample data: nothing is sent." };
}

export default async function Page({ params }: PageProps<"/dev/app/help/[id]">) {
  const { id } = await params;
  const question = questions.find((question) => question.id === id);
  if (!question) notFound();
  const at = (hours: number) => new Date(now.getTime() - hours * 3_600_000).toISOString();
  return (
    <Question
      question={{
        ...question,
        company: "Abay Freight PLC",
        actions: question.status.code === "closed" ? ["reply"] : ["reply", "close"],
        messages: [
          {
            author: "Dawit Bekele",
            from_kiflet: false,
            body: "Abebe Girma gets “Incorrect login details”.\n\nWe gave him a new PIN this morning, and it is the same.",
            at: at(26),
          },
          {
            author: "Hana",
            from_kiflet: true,
            body: "His number ends in 45 on his page and in 54 on his phone. Could you check which is right?",
            at: at(1),
          },
        ],
      }}
      now={now}
      timeZone="Africa/Addis_Ababa"
      base={base}
      once="1"
      reply={refuse}
      close={refuse}
    />
  );
}
