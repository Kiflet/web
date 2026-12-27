"use client";

import { useRef, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { AskFirst, type Question } from "./ask-first";

// A button for something that is asked first.
export function AskButton({
  name,
  question,
  look,
  label,
  children,
}: {
  // Whom or what it is about.
  name: string;
  question: Question;
  look?: "primary" | "danger" | "quiet";
  // What it is called, when its words alone don't say what it is about.
  label?: string;
  children: ReactNode;
}) {
  // As it was when it was asked, whatever changes on the page meanwhile.
  const [asking, ask] = useState<Question>();
  const opener = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Button ref={opener} look={look} aria-label={label} onClick={() => ask(question)}>
        {children}
      </Button>
      {asking && (
        <AskFirst
          name={name}
          question={asking}
          onClose={() => ask(undefined)}
          opener={opener}
        />
      )}
    </>
  );
}
