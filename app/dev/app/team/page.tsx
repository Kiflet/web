import { TeamPage } from "@/components/team/team-page";
import { base, now, team } from "../../samples";
import { refuse } from "../../refuse";
import { reset } from "./actions";

export default function Page() {
  return (
    <TeamPage
      team={team}
      company="Abay Freight PLC"
      now={now}
      timeZone="Africa/Addis_Ababa"
      actions={{ reset, setActive: refuse, anonymise: refuse }}
      base={base}
    />
  );
}
