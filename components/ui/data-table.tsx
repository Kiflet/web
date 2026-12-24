import type { ReactNode } from "react";

import { cx } from "@/lib/cx";

export interface Column<Row> {
  title: string;
  // Its share of the width, in percent.
  width: number;
  right?: boolean;
  cell: (row: Row) => ReactNode;
}

// The first column names the row. A narrow screen scrolls the table inside its
// panel, never the page.
export function DataTable<Row>({
  label,
  columns,
  rows,
  rowKey,
  minWidth,
}: {
  label: string;
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string;
  minWidth?: number;
}) {
  return (
    <div className="table-scroll" role="region" aria-label={label} tabIndex={0}>
      <table className="data" aria-label={label} style={{ minWidth }}>
        <thead>
          <tr>
            {columns.map(({ title, width, right }) => (
              <th
                key={title}
                scope="col"
                className={cx(right && "text-right")}
                style={{ width: `${width}%` }}
              >
                {title || <span className="sr-only">Actions</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)}>
              {columns.map(({ title, right, cell }, i) =>
                i === 0 ? (
                  <th key={title} scope="row">
                    {cell(row)}
                  </th>
                ) : (
                  <td key={title} className={cx(right && "text-right")}>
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
