import { Question } from "@/components/help/question";
import { base, question } from "../../../platform-samples";
import { refuse } from "../../../refuse";
import { now } from "../../../samples";

export default function Page() {
  return (
    <Question
      operator
      question={question}
      now={now}
      timeZone="Africa/Addis_Ababa"
      base={base}
      once="1"
      reply={refuse}
      close={refuse}
    />
  );
}
