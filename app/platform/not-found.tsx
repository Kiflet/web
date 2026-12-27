import { PageHead } from "@/components/ui/panel";
import { To } from "@/components/ui/to";

export default function NotFound() {
  return (
    <>
      <PageHead title="Page not found" />
      <p className="max-w-[40em] text-[1.1875rem]">
        It doesn’t exist, or it has moved. <To href="/platform">Back to the companies</To>
      </p>
    </>
  );
}
