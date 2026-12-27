import { tiles } from "@/lib/map/tiles";
import { emptyMap, fleetMap, newCompany, overview } from "../overview-samples";
import { base, now } from "../samples";
import { Sample } from "./overview";

// With `?show=map` the map in place of the roads, with `?show=new` a new company.
export default async function Page({ searchParams }: PageProps<"/dev/app">) {
  const { show } = await searchParams;
  const isNew = show === "new";
  return (
    <Sample
      overview={isNew ? newCompany : overview}
      fleet={isNew ? emptyMap : fleetMap}
      view={show === "map" ? "map" : "road"}
      tiles={tiles()}
      now={now}
      timeZone="Africa/Addis_Ababa"
      base={base}
    />
  );
}
