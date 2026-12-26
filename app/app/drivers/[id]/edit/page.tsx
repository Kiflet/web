import type { Metadata } from "next";

import { EditDriver } from "@/components/drivers/driver-form";
import { answer } from "@/lib/api/answer";
import { refused } from "@/lib/api/refused";
import { api } from "@/lib/api/server";
import { save } from "../../actions";

export const metadata: Metadata = { title: "Edit a driver" };

export default async function Page({ params }: PageProps<"/app/drivers/[id]/edit">) {
  const { id } = await params;
  const [driver, options] = await Promise.all([
    answer(api().GET("/drivers/{id}", { params: { path: { id } } })),
    answer(api().GET("/drivers/options")),
  ]);
  if (driver.refusal) return refused(driver.refusal);
  if (options.refusal) return refused(options.refusal);
  return (
    <EditDriver
      action={save.bind(null, id)}
      driver={driver.data}
      version={driver.version ?? ""}
      options={options.data}
      base="/app"
    />
  );
}
