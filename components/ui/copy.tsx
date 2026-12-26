"use client";

import { Check, Copy as Icon } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "./button";

// Copies something to paste elsewhere, and says so for a moment.
export function Copy({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const wait = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(wait);
  }, [copied]);
  return (
    <Button
      onClick={() =>
        // Refused where the page isn't served over HTTPS: the text is there to select.
        navigator.clipboard?.writeText(text).then(
          () => setCopied(true),
          () => {},
        )
      }
    >
      {copied ? <Check aria-hidden /> : <Icon aria-hidden />}
      <span aria-live="polite">{copied ? "Copied" : label}</span>
    </Button>
  );
}
