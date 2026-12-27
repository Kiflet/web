import { Landing } from "@/components/public/landing";
import { prices } from "../samples";

export default function Page() {
  return <Landing prices={prices} signedIn={false} />;
}
