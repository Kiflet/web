import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import { count } from "@/lib/format/numbers";

// The numbers to show of so many pages: the first, the last and those around the
// open one, with 0 for a gap.
export function numbers(page: number, last: number): number[] {
  const near = [1, page - 1, page, page + 1, last].filter((n) => n >= 1 && n <= last);
  const shown = [...new Set(near)].toSorted((a, b) => a - b);
  return shown.flatMap((n, i) => {
    const gap = n - (shown[i - 1] ?? 0) - 1;
    // One page left out takes the room its number would.
    return gap === 0 ? [n] : [gap === 1 ? n - 1 : 0, n];
  });
}

// Which part of a list is shown, and the way to the rest.
export function Pages({
  page,
  perPage,
  total,
  href,
}: {
  page: number;
  perPage: number;
  total: number;
  href: (page: number) => string;
}) {
  const last = Math.ceil(total / perPage);
  if (last <= 1) return null;
  const first = (page - 1) * perPage + 1;
  return (
    <div className="pages">
      <p>
        {count(first)}–{count(Math.min(page * perPage, total))} of {count(total)}
      </p>
      <nav aria-label="Pages">
        {page > 1 && (
          <Link href={href(page - 1)} className="btn btn-quiet">
            <ChevronLeft aria-hidden />
            Previous
          </Link>
        )}
        {numbers(page, last).map((n, i) =>
          n === 0 ? (
            <span key={`gap-${i}`}>…</span>
          ) : (
            <Link
              key={n}
              href={href(n)}
              aria-label={`Page ${n}`}
              aria-current={n === page ? "page" : undefined}
            >
              {n}
            </Link>
          ),
        )}
        {page < last && (
          <Link href={href(page + 1)} className="btn btn-quiet">
            Next
            <ChevronRight aria-hidden />
          </Link>
        )}
      </nav>
    </div>
  );
}
