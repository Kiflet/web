import { Ask } from "@/components/help/ask";
import { Back, PageHead } from "@/components/ui/panel";
import type { FormState } from "@/lib/form";
import { base } from "../../../samples";

async function refuse(): Promise<FormState> {
  "use server";
  return { problem: "This page shows sample data: nothing is sent." };
}

export default function Page() {
  return (
    <>
      <PageHead
        back={<Back href={`${base}/help`}>Help</Back>}
        title="Ask a question"
        about="We answer here, and email the answer to dawit@abay.et."
      />
      <Ask
        action={refuse}
        once="1"
        back={`${base}/help`}
        start={{
          fields: { body: "Write your message." },
          typed: { subject: "A driver can’t sign in" },
        }}
      />
    </>
  );
}
