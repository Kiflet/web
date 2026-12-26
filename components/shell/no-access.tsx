import { PageHead } from "@/components/ui/panel";
import { To } from "@/components/ui/to";

// A page of the dashboard that isn't for this person.
export function NoAccess() {
  return (
    <>
      <PageHead title="You don’t have access to this page" />
      <p className="max-w-[40em] text-[1.1875rem]">
        Your role doesn’t include it. Ask your company’s administrator if you need it.
      </p>
      <p>
        <To href="/app">Back to the overview</To>
      </p>
    </>
  );
}
