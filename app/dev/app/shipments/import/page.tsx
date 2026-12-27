import { Import } from "@/components/shipments/import";
import { refuse } from "../../../refuse";
import { base, now } from "../../../samples";
import { importGuide, importReady, importWrong } from "../../../shipment-samples";

// Before a file is chosen, and with one that was checked: `?file=ready` or `wrong`.
export default async function Page({
  searchParams,
}: PageProps<"/dev/app/shipments/import">) {
  const { file } = await searchParams;
  const checked = { ready: importReady, wrong: importWrong }[`${file}`];
  return (
    <Import
      guide={importGuide}
      check={refuse}
      book={refuse}
      once="1"
      now={now}
      timeZone="Africa/Addis_Ababa"
      base={base}
      start={{ checked }}
    />
  );
}
