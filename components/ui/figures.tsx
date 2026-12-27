import Link from "next/link";

import { cx } from "@/lib/cx";
import { count } from "@/lib/format/numbers";

export interface Figure {
  value: string | number;
  // "17 of 20": the 20.
  of?: number;
  label: string;
  // A smaller line under it.
  about?: string;
  href?: string;
  needsYou?: boolean;
}

export function Figures({ figures }: { figures: Figure[] }) {
  return (
    <div className="figures">
      {figures.map(({ value, of, label, about, href, needsYou }) => {
        const content = (
          <>
            <strong className={cx(String(value).length > 10 && "long")}>
              {value}
              {of !== undefined && <span className="of"> of {count(of)}</span>}
            </strong>
            <span>{label}</span>
            {about && <small>{about}</small>}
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
