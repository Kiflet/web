"use client";

import type { Schema } from "@kiflet/api";
import { useRef, type ComponentProps } from "react";

import { Import, type CheckState } from "@/components/shipments/import";
import { asked } from "@/lib/api/browser";
import { sentBack, typed, type FormState } from "@/lib/form";

const file = {
  headers: { "Content-Type": "text/csv" },
  bodySerializer: (body: unknown) => body as BodyInit,
};

// The file stays in the browser: it is sent once to be checked, and the same again to
// be booked.
export function LiveImport(props: Omit<ComponentProps<typeof Import>, "check" | "book">) {
  const chosen = useRef<File>(null);

  const check = async (_: CheckState, form: FormData): Promise<CheckState> => {
    const body = form.get("file") as File;
    const { data, refusal } = await asked<Schema<"ImportCheck">>((api) =>
      api.POST("/shipments/import", { ...file, body: body as unknown as string }),
    );
    if (refusal) return sentBack(refusal, form);
    chosen.current = body;
    return { checked: data };
  };

  const book = async (_: FormState, form: FormData): Promise<FormState> => {
    const { data, refusal } = await asked<Schema<"ImportBooked">>((api) =>
      api.POST("/shipments/import/confirm", {
        ...file,
        params: { header: { "Idempotency-Key": typed(form, "once") } },
        body: chosen.current as unknown as string,
      }),
    );
    if (refusal) return sentBack(refusal, form);
    const { booked } = data;
    return {
      said: booked === 1 ? "1 shipment is booked." : `${booked} shipments are booked.`,
      to: "/app/shipments?tab=pending",
    };
  };

  return <Import {...props} check={check} book={book} />;
}
