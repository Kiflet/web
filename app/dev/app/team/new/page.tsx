import { InviteForm } from "@/components/team/person-form";
import { base, team } from "../../../samples";
import { reset } from "../actions";

export default function Page() {
  return <InviteForm action={reset} once="once" roles={team.roles} base={base} />;
}
