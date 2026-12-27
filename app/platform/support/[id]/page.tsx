import { randomUUID } from "node:crypto";

import type { Metadata } from "next";
import { cache } from "react";

import { Question } from "@/components/help/question";
import { answer } from "@/lib/api/answer";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { close, reply } from "../../../app/help/actions";

const questionOf = cache((id: string) =>
  answer(api().GET("/tickets/{id}", { params: { path: { id } } })),
);

type Props = PageProps<"/platform/support/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { data } = await questionOf((await params).id);
  return { title: data?.subject ?? "Support" };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const [question, me] = await Promise.all([questionOf(id), getMe()]);
  if (question.refusal) return refused(question.refusal);
  if (me.refusal) return refused(me.refusal);
  return (
    <Question
      operator
      question={question.data}
      now={new Date()}
      timeZone={me.data.time_zone}
      base="/platform"
      once={randomUUID()}
      reply={reply.bind(null, id)}
      close={close.bind(null, id)}
    />
  );
}
