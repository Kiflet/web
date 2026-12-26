import { EditMember } from "@/components/team/person-form";
import { base, team } from "../../../../samples";
import { refuse } from "../../../../refuse";

// Someone else changed their phone and role meanwhile.
export default function Page() {
  return (
    <EditMember
      action={refuse}
      member={team.members[1]!}
      version="1"
      roles={team.roles}
      base={base}
      start={{
        problem:
          "Someone else changed this while you had it open. Look at how it is now, then make your change again.",
        typed: { full_name: "Hirut Alemu", phone: "0911039465", role: "dispatcher" },
        now: { phone: "0911039499", role: "admin" },
      }}
    />
  );
}
