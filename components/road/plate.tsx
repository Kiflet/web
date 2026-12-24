import { cx } from "@/lib/cx";

// A region's letters in Amharic, as they are on the plate itself.
const regions: Record<string, string> = {
  AA: "አአ",
  AM: "አማ",
  DR: "ድሬ",
  ET: "ኢት",
  OR: "ኦሮ",
};

// A truck's number plate. One that isn't written code-region-number is shown
// as it was typed.
export function Plate({ number, large }: { number: string; large?: boolean }) {
  const parts = /^(\d)-([A-Z]{2})-(\w+)$/.exec(number);
  return (
    <span
      className={cx("plate", large && "plate-large")}
      role="img"
      aria-label={`Plate ${number}`}
    >
      {parts ? (
        <>
          <span className="plate-code">{parts[1]}</span>
          <span className="plate-region">
            <span lang="am">{regions[parts[2] ?? ""]}</span>
            <span>{parts[2]}</span>
          </span>
          <span>{parts[3]}</span>
        </>
      ) : (
        <span>{number}</span>
      )}
    </span>
  );
}
