"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

// The first of many, and a button for the rest.
export function useFirst<T>(all: T[], first: number, words: (more: number) => string) {
  const [open, setOpen] = useState(false);
  const more = all.length - first;
  return {
    shown: open ? all : all.slice(0, first),
    rest: !open && more > 0 && (
      <Button onClick={() => setOpen(true)}>{words(more)}</Button>
    ),
  };
}
