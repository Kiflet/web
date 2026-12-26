"use client";

import { Button } from "@/components/ui/button";
import { PageHead } from "@/components/ui/panel";
import failed from "@/messages/failed.json";

export function Failed({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const words = failed.en;
  return (
    <>
      <PageHead title={words.title} />
      <div className="flex max-w-[40em] flex-col items-start gap-5 text-[1.1875rem]">
        <p>{words.detail}</p>
        {error.digest && <p>{words.reference.replace("{digest}", error.digest)}</p>}
        <Button look="primary" onClick={reset}>
          {words.again}
        </Button>
      </div>
    </>
  );
}
