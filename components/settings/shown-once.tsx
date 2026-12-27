import { Copy } from "@/components/ui/copy";

// A secret, to be copied to where it is used.
export function ShownSecret({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-panel bg-sunk px-5 py-3.5">
      <output aria-label={label} className="font-mono wrap-anywhere select-all">
        {value}
      </output>
      <Copy text={value} />
    </div>
  );
}
