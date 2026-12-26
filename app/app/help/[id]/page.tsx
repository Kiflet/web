import { randomUUID } from "node:crypto";

import type { Metadata } from "next";
import { cache } from "react";

import { Question } from "@/components/help/question";
import { answer } from "@/lib/api/answer";
import { getMe } from "@/lib/api/me";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { close, reply } from "../actions";

const getQuestion = cache((id: string) =>
  answer(api().GET("/tickets/{id}", { params: { path: { id } } })),
);

export async function generateMetadata({
  params,
}: PageProps<"/app/help/[id]">): Promise<Metadata> {
  const { data } = await getQuestion((await params).id);
  return { title: data?.subject ?? "Help" };
}

export default async function Page({ params }: PageProps<"/app/help/[id]">) {
  const { id } = await params;
  const [question, me] = await Promise.all([getQuestion(id), getMe()]);
  if (question.refusal) return refused(question.refusal);
  if (me.refusal) return refused(me.refusal);
  return (
    <Question
      question={question.data}
      now={new Date()}
      timeZone={me.data.time_zone}
      base="/app"
      once={randomUUID()}
      reply={reply.bind(null, id)}
      close={close.bind(null, id)}
    />
  );
}
