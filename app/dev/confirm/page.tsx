import { Confirm } from "@/components/public/confirm";
import { delivery, now } from "../samples";

export default function Page() {
  return <Confirm delivery={delivery} now={now} />;
}
