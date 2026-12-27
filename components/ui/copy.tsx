"use client";

import { Check, Copy as Icon } from "lucide-react";
import { useEffect, useState } from "react";

import { Button, IconButton } from "./button";

// Copies something to paste elsewhere, and says so for a moment.
export function Copy({
  text,
  label = "Copy",
  bare,
}: {
  text: string;
  label?: string;
  // Only its icon, beside what it copies.
  bare?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const wait = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(wait);
  }, [copied]);
  const copy = () =>
    // Refused where the page isn't served over HTTPS: the text is there to select.
    void navigator.clipboard?.writeText(text).then(
      () => setCopied(true),
      () => {},
    );
  const icon = copied ? <Check aria-hidden /> : <Icon aria-hidden />;
  if (bare)
    return (
      <>
        <IconButton label={label} onClick={copy}>
          {icon}
        </IconButton>
        <span role="status" className="sr-only">
          {copied && "Copied"}
        </span>
      </>
    );
  return (
    <Button onClick={copy}>
      {icon}
      <span aria-live="polite">{copied ? "Copied" : label}</span>
    </Button>
  );
}
