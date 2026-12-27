import type { CSSProperties, ReactNode } from "react";

import { cx } from "@/lib/cx";

export interface Column<Row> {
  title: string;
  // Shown at the top in place of the title: a way to sort by it.
  head?: ReactNode;
  sorted?: "ascending" | "descending";
  // Its share of the width, in percent.
  width: number;
  right?: boolean;
  // Left out of a phone's cards, which hold three or four things.
  wide?: boolean;
  cell: (row: Row) => ReactNode;
}

// The first column names the row. A narrow screen scrolls the table inside its
// panel, never the page; `cards` makes a card of each row on a phone instead, with
// a last column without a title, its actions, in the corner.
export function DataTable<Row>({
  label,
  columns,
  rows,
  rowKey,
  minWidth,
  cards,
  isNew,
}: {
  label: string;
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string;
  minWidth?: number;
  cards?: boolean;
  // One that has just come, which is shown for a moment.
  isNew?: (row: Row) => boolean;
}) {
  return (
    <div className="table-scroll" role="region" aria-label={label} tabIndex={0}>
      <table
        className={cx("data", cards && "data-cards")}
        aria-label={label}
        style={minWidth ? ({ "--wide": `${minWidth}px` } as CSSProperties) : undefined}
      >
        <thead>
          <tr>
            {columns.map(({ title, head, sorted, width, right }) => (
              <th
                key={title}
                scope="col"
                aria-sort={sorted}
                className={cx(right && "end")}
                style={{ width: `${width}%` }}
              >
                {head ?? (title || <span className="sr-only">Actions</span>)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)} className={cx(isNew?.(row) && "just-come")}>
              {columns.map(({ title, right, wide, cell }, i) =>
                i === 0 ? (
                  <th key={title} scope="row">
                    {cell(row)}
                  </th>
                ) : (
                  <td
                    key={title}
                    data-label={title || undefined}
                    className={cx(right && "end", wide && "wide")}
                  >
                    {cell(row)}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
