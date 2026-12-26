"use client";

import { Search } from "lucide-react";
import { useState } from "react";

import { Panel } from "@/components/ui/panel";
import { mentions, wordsOf } from "@/lib/words";
import { topics } from "./topics";

// The answers by topic. A search opens those that mention every word of it.
export function Answers({ driverApp, texts }: { driverApp: string; texts: string }) {
  const [search, setSearch] = useState("");
  const looking = search.trim() !== "";
  const found = topics(driverApp, texts)
    .map(({ answers, ...topic }) => ({
      ...topic,
      answers: answers.filter(
        ({ question, answer }) =>
          !looking || mentions(`${question} ${wordsOf(answer)}`, search.trim()),
      ),
    }))
    .filter(({ answers }) => answers.length > 0);
  const count = found.reduce((sum, { answers }) => sum + answers.length, 0);
  return (
    <section aria-labelledby="answers" className="flex flex-col gap-4.5">
      <h2 id="answers" className="sr-only">
        Answers
      </h2>
      <div role="search" className="relative max-w-[520px]">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-mute"
        />
        <input
          type="search"
          className="input pl-11!"
          aria-label="Search the answers"
          placeholder="Search the answers"
          autoComplete="off"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <p role="status" className={looking ? "text-mute" : "sr-only"}>
        {looking &&
          (count === 0
            ? "Nothing matches. Ask us below."
            : `${count} ${count === 1 ? "answer" : "answers"}`)}
      </p>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(420px,100%),1fr))] items-start gap-6 max-desk:gap-4.5">
        {found.map(({ title, icon: Icon, answers }) => (
          <Panel
            key={title}
            title={title}
            actions={<Icon aria-hidden className="text-mute" />}
          >
            {answers.map(({ question, answer }) => (
              // Opened or closed anew by a search, and by hand in between.
              <details
                key={`${question} ${looking}`}
                open={looking}
                className="border-t-[1.5px] border-rule"
              >
                <summary className="cursor-pointer py-3 font-semibold">
                  {question}
                </summary>
                <p className="pb-4">{answer}</p>
              </details>
            ))}
          </Panel>
        ))}
      </div>
    </section>
  );
}
