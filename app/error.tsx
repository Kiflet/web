"use client";

import { useLocale } from "next-intl";

import { DeadEnd } from "@/components/shell/dead-end";
import { Button } from "@/components/ui/button";
import { error as am } from "@/messages/am.json";
import { error as en } from "@/messages/en.json";

// The page failed on the server or in the browser. It keeps its own words,
// because what failed may be what fetches them.
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const words = { en, am }[useLocale()];
  return (
    <DeadEnd
      stopped
      title={words.internal}
      actions={
        <Button look="primary" onClick={reset}>
          {words.again}
        </Button>
      }
    >
      <p>{words.internalDetail}</p>
      {error.digest && <p>{words.reference.replace("{digest}", error.digest)}</p>}
    </DeadEnd>
  );
}
