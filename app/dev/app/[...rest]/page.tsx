import { Road } from "@/components/road/road";
import { ButtonLink } from "@/components/ui/button";
import { PageHead, Panel } from "@/components/ui/panel";
import { base } from "../../samples";

// Where a sample page links to one that isn't built.
export default function NotBuilt() {
  return (
    <>
      <PageHead title="Not built yet" />
      <Panel>
        <div aria-hidden>
          <Road trucks={[]} />
        </div>
        <p className="my-5">
          This page is on the design canvas. It is built in its wave (docs/migration.md).
        </p>
        <ButtonLink href={base}>Overview</ButtonLink>
      </Panel>
    </>
  );
}
