"use client";

import { Ellipsis } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";

import { Button, IconButton } from "@/components/ui/button";
import { Menu, type MenuItem } from "@/components/ui/menu";
import { AskFirst, type Question } from "./ask-first";

export interface Ask {
  label: string;
  icon: ReactNode;
  question: Question;
}

// What can be done to someone, behind one button, each asked first.
export function PersonMenu({
  name,
  links = [],
  asks,
  words,
}: {
  name: string;
  links?: MenuItem[];
  asks: Ask[];
  // On the button. Without them it is an icon, for a row.
  words?: string;
}) {
  const [asking, ask] = useState<Question>();
  const opener = useRef<HTMLButtonElement>(null);
  if (links.length + asks.length === 0) return null;
  return (
    <>
      <Menu
        trigger={
          words ? (
            <Button ref={opener}>
              {words}
              <Ellipsis aria-hidden />
            </Button>
          ) : (
            <IconButton ref={opener} label={`More for ${name}`}>
              <Ellipsis aria-hidden />
            </IconButton>
          )
        }
        items={[
          ...links,
          ...asks.map(({ label, icon, question }) => ({
            label,
            icon,
            danger: question.danger,
            onSelect: () => ask(question),
          })),
        ]}
      />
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
