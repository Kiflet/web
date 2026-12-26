import { cx } from "@/lib/cx";

// A region's letters in Amharic, as they are on the plate itself.
const regions: Record<string, string> = {
  AA: "አአ",
  AM: "አማ",
  DR: "ድሬ",
  ET: "ኢት",
  OR: "ኦሮ",
};

// The code, the region and the number, as people write them: "3-AA-47210" or
// "3-A47210 AA".
function parts(number: string): [string, string, string] | undefined {
  const [, code, region, digits] = /^(\d)-([A-Z]{2})-(\w+)$/.exec(number) ?? [];
  if (code) return [code, region!, digits!];
  const [, before, serial, after] = /^(\d)-(\w+) ([A-Z]{2})$/.exec(number) ?? [];
  return before ? [before, after!, serial!] : undefined;
}

// A truck's number plate. One written otherwise is shown as it was typed.
export function Plate({ number, large }: { number: string; large?: boolean }) {
  const [code, region, digits] = parts(number) ?? [];
  return (
    <span
      className={cx("plate", large && "plate-large")}
      role="img"
      aria-label={`Plate ${number}`}
    >
      {region ? (
        <>
          <span className="plate-code">{code}</span>
          <span className="plate-region">
            <span lang="am">{regions[region]}</span>
            <span>{region}</span>
          </span>
          <span>{digits}</span>
        </>
      ) : (
        <span>{number}</span>
      )}
    </span>
  );
}
