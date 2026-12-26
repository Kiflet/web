import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { PublicShell } from "@/components/shell/public-shell";

// Asks for a tracking number. It is a plain GET, so it needs no JavaScript.
export async function TrackForm({ number, error }: { number?: string; error?: string }) {
  const t = await getTranslations("form");
  return (
    <>
      <form action="/track" className="flex flex-col gap-4">
        <TextField
          name="n"
          label={t("number")}
          error={error}
          defaultValue={number}
          placeholder="ET-…"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          required
        />
        <Button type="submit" look="primary" large>
          {t("track")}
        </Button>
      </form>
      <p className="mt-4">
        <Link href="/track/phone" prefetch={false}>
          {t("lost")}
        </Link>
      </p>
    </>
  );
}

export async function TrackPage(props: { number?: string; error?: string }) {
  const t = await getTranslations("form");
  return (
    <PublicShell>
      <h1 className="mt-2">{t("title")}</h1>
      <p className="text-lg">{t("help")}</p>
      <section className="panel">
        <TrackForm {...props} />
      </section>
    </PublicShell>
  );
}
