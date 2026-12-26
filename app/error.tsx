"use client";

import { DeadEnd } from "@/components/shell/dead-end";
import { Button } from "@/components/ui/button";
import { useReaderLanguage } from "@/lib/i18n/reader";
import failed from "@/messages/failed.json";

// The page failed on the server or in the browser. It has its own words, because
// what failed may be what fetches the others, and because every page carries it.
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const words = failed[useReaderLanguage()];
  return (
    <DeadEnd
      stopped
      title={words.title}
      actions={
        <Button look="primary" onClick={reset}>
          {words.again}
        </Button>
      }
    >
      <p>{words.detail}</p>
      {error.digest && <p>{words.reference.replace("{digest}", error.digest)}</p>}
    </DeadEnd>
  );
}
