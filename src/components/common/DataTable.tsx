import React, { type ReactNode } from "react";

export interface DataTableColumn<T> {
  key: string;
  header: ReactNode;
  cell: (row: T, idx: number) => ReactNode;
  className?: string;
  headerClassName?: string;
  mobileHide?: boolean;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  keyExtractor: (row: T, idx: number) => string | number;
  isLoading?: boolean;
  emptyState?: ReactNode;
  className?: string;
  tableClassName?: string;
  stickyHeader?: boolean;
  caption?: string;
}

const SKELETON_ROWS = 5;

export function DataTable<T>({
  columns,
  data,
  keyExtractor,
  isLoading = false,
  emptyState,
  className = "",
  tableClassName = "",
  stickyHeader = false,
  caption,
}: DataTableProps<T>) {
  const columnCount = Math.max(columns.length, 1);

  const containerClasses = [
    "overflow-x-auto rounded-2xl",
    "border border-[#E5EAE6] bg-white shadow-xs",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={containerClasses} aria-busy={isLoading}>
      <span
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {isLoading
          ? "Memuat data..."
          : data.length === 0
            ? "Tidak ada data"
            : `${data.length} data berhasil dimuat`}
      </span>

      <table
        className={[
          "w-full min-w-125 border-collapse text-ui-base",
          tableClassName,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {caption && <caption className="sr-only">{caption}</caption>}

        <thead>
          <tr className="border-b border-border-green bg-main-bg">
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={[
                  "px-4 py-3 text-center",
                  "text-ui-sm font-semibold uppercase tracking-wide",
                  "text-secondary-text",
                  stickyHeader ? "sticky top-0 z-10 bg-main-bg" : "",
                  col.mobileHide ? "hidden sm:table-cell" : "",
                  col.headerClassName ?? "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>

        <tbody className="divide-y divide-border-green">
          {isLoading ? (
            Array.from({ length: SKELETON_ROWS }, (_, rowIndex) => (
              <tr key={`loading-${rowIndex}`} aria-hidden="true">
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={[
                      "px-4 py-3",
                      col.mobileHide ? "hidden sm:table-cell" : "",
                      col.className ?? "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    <div className="h-4 w-full max-w-45 animate-pulse rounded bg-border-green motion-reduce:animate-none" />
                  </td>
                ))}
              </tr>
            ))
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={columnCount} className="px-4 py-8 text-center">
                {emptyState ?? (
                  <span className="text-ui-base text-secondary-text">
                    Tidak ada data
                  </span>
                )}
              </td>
            </tr>
          ) : (
            data.map((row, rowIndex) => (
              <tr
                key={keyExtractor(row, rowIndex)}
                className={[
                  "transition-colors",
                  "hover:bg-main-bg",
                  "motion-reduce:transition-none",
                ].join(" ")}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={[
                      "px-4 py-3 text-primary-text",
                      col.mobileHide ? "hidden sm:table-cell" : "",
                      col.className ?? "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    {col.cell(row, rowIndex)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default DataTable;
