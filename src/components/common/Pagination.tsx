"use client";

import React, { useId } from "react";

export interface PaginationProps<T extends number = number> {
  currentPage: number;
  totalPages: number;
  itemsPerPage: T;
  perPageOptions: readonly T[] | T[];
  onItemsPerPageChange: (value: T) => void;
  onGoToPage: (page: number) => void;
  className?: string;
}

function getPageNumbers(
  currentPage: number,
  totalPages: number,
): (number | "ellipsis")[] {
  if (totalPages <= 0) return [];

  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages: (number | "ellipsis")[] = [1];

  if (currentPage > 3) pages.push("ellipsis");

  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  for (let page = start; page <= end; page++) {
    pages.push(page);
  }

  if (currentPage < totalPages - 2) pages.push("ellipsis");

  pages.push(totalPages);

  return pages;
}

export function Pagination<T extends number = number>({
  currentPage,
  totalPages,
  itemsPerPage,
  perPageOptions,
  onItemsPerPageChange,
  onGoToPage,
  className = "",
}: PaginationProps<T>) {
  const selectId = useId();

  const safeTotalPages = Math.max(0, Math.floor(totalPages));

  const safeCurrentPage =
    safeTotalPages > 0
      ? Math.min(Math.max(1, Math.floor(currentPage)), safeTotalPages)
      : 0;

  const pageNumbers = getPageNumbers(safeCurrentPage, safeTotalPages);

  const isFirstPage = safeCurrentPage <= 1;
  const isLastPage = safeTotalPages === 0 || safeCurrentPage >= safeTotalPages;

  const navigationButtonClass = [
    "inline-flex h-8 w-8 shrink-0 items-center justify-center",
    "rounded-lg border border-border-green bg-white text-secondary-text",
    "transition-colors hover:border-primary-green hover:text-primary-green",
    "focus-visible:outline-none focus-visible:ring-2",
    "focus-visible:ring-accent-green/40",
    "disabled:cursor-not-allowed disabled:opacity-40",
  ].join(" ");

  const previousIcon = (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="h-3.5 w-3.5"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="m15 18-6-6 6-6" />
    </svg>
  );

  const nextIcon = (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="h-3.5 w-3.5"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="m9 18 6-6-6-6" />
    </svg>
  );

  return (
    <div
      className={[
        "mt-4 flex w-full min-w-0 flex-row items-center justify-between gap-2",
        "rounded-xl border border-border-green bg-white",
        "px-2.5 py-3 shadow-xs sm:px-4",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {/* Pilihan jumlah data */}
      <div className="flex min-w-0 flex-1 items-center gap-1 text-ui-xs text-secondary-text sm:flex-none sm:gap-1.5 sm:text-ui-base">
        <label htmlFor={selectId} className="shrink-0">
          Tampilkan
        </label>

        <select
          id={selectId}
          value={itemsPerPage}
          onChange={(event) =>
            onItemsPerPageChange(Number(event.target.value) as T)
          }
          className={[
            "min-w-0 shrink-0 cursor-pointer rounded-lg",
            "border border-border-green bg-white px-1.5 py-1",
            "text-ui-xs text-primary-text outline-none transition-colors",
            "hover:border-primary-green",
            "focus:border-primary-green focus:ring-2",
            "focus:ring-accent-green/30",
            "sm:px-2 sm:text-ui-base",
          ].join(" ")}
        >
          {perPageOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>

        <span className="shrink-0">per halaman</span>
      </div>

      {/* Mobile: navigasi ringkas */}
      <nav
        aria-label="Pagination"
        className="flex shrink-0 items-center gap-1 md:hidden"
      >
        <button
          type="button"
          onClick={() => onGoToPage(safeCurrentPage - 1)}
          disabled={isFirstPage}
          aria-label="Halaman sebelumnya"
          className={navigationButtonClass}
        >
          {previousIcon}
        </button>

        <span className="min-w-8 whitespace-nowrap text-center text-ui-xs text-secondary-text">
          <span className="font-semibold text-primary-text">
            {safeCurrentPage}
          </span>
          {" / "}
          {safeTotalPages}
        </span>

        <button
          type="button"
          onClick={() => onGoToPage(safeCurrentPage + 1)}
          disabled={isLastPage}
          aria-label="Halaman berikutnya"
          className={navigationButtonClass}
        >
          {nextIcon}
        </button>
      </nav>

      {/* Desktop: navigasi nomor halaman */}
      <nav
        aria-label="Pagination"
        className="hidden shrink-0 items-center justify-end gap-1 md:flex"
      >
        <button
          type="button"
          onClick={() => onGoToPage(safeCurrentPage - 1)}
          disabled={isFirstPage}
          aria-label="Halaman sebelumnya"
          className={navigationButtonClass}
        >
          {previousIcon}
        </button>

        <div className="flex items-center gap-1">
          {pageNumbers.map((page, index) =>
            page === "ellipsis" ? (
              <span
                key={`ellipsis-${index}`}
                aria-hidden="true"
                className="flex h-8 w-7 shrink-0 items-center justify-center text-ui-base text-secondary-text"
              >
                …
              </span>
            ) : (
              <button
                key={page}
                type="button"
                onClick={() => onGoToPage(page)}
                aria-label={`Halaman ${page}`}
                aria-current={page === safeCurrentPage ? "page" : undefined}
                className={[
                  "inline-flex h-8 w-8 shrink-0 items-center justify-center",
                  "rounded-lg text-ui-base font-medium transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2",
                  "focus-visible:ring-accent-green/40",
                  page === safeCurrentPage
                    ? "bg-primary-green text-white shadow-xs"
                    : "border border-border-green bg-white text-primary-text hover:border-primary-green hover:text-primary-green",
                ].join(" ")}
              >
                {page}
              </button>
            ),
          )}
        </div>

        <button
          type="button"
          onClick={() => onGoToPage(safeCurrentPage + 1)}
          disabled={isLastPage}
          aria-label="Halaman berikutnya"
          className={navigationButtonClass}
        >
          {nextIcon}
        </button>
      </nav>
    </div>
  );
}

export default Pagination;
