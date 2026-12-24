import Link from "next/link";

import { cx } from "@/lib/cx";

export interface Figure {
  value: string | number;
  // "17 of 20": the 20.
  of?: number;
  label: string;
  href?: string;
  needsYou?: boolean;
}

export function Figures({ figures }: { figures: Figure[] }) {
  return (
    <div className="figures">
      {figures.map(({ value, of, label, href, needsYou }) => {
        const content = (
          <>
            <strong>
              {value}
              {of !== undefined && <span className="of"> of {of}</span>}
            </strong>
            <span>{label}</span>
          </>
        );
        const className = cx(needsYou && "needs-you");
        return href ? (
          <Link key={label} href={href} className={className}>
            {content}
          </Link>
        ) : (
          <div key={label} className={className}>
            {content}
          </div>
        );
      })}
    </div>
  );
}
