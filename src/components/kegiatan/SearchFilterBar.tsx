"use client";

import { useEffect, useState } from "react";

import type { SortConfig } from "../../backend/kegiatan/types";

import { SearchInput, Button, IconButton, CloseIcon } from "../common";

type Props = {
  search: string;
  setSearch: (value: string) => void;
  filterStatus: string;
  setFilterStatus: (value: string) => void;
  hasActiveFilters: boolean;
  sortConfig: SortConfig;
  setSortConfig: (config: SortConfig) => void;
  onReset: () => void;
};

const STATUS_LABEL_MAP: Record<string, string> = {
  akan_berlangsung: "Akan berlangsung",
  sedang_berlangsung: "Sedang berlangsung",
  selesai: "Selesai",
};

const SORT_OPTIONS = [
  { value: "terbaru", label: "Terbaru" },
  { value: "tanggal_terdekat", label: "Tanggal terdekat" },
  { value: "nama_asc", label: "Nama A - Z" },
  { value: "nama_desc", label: "Nama Z - A" },
];

const STATUS_OPTIONS = [
  { value: "", label: "Semua" },
  { value: "akan_berlangsung", label: "Akan berlangsung" },
  { value: "sedang_berlangsung", label: "Sedang berlangsung" },
  { value: "selesai", label: "Selesai" },
];

const FILTER_ICON = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M4 6h16M7 12h10m-7 6h4" />
  </svg>
);

export default function SearchFilterBar({
  search,
  setSearch,
  filterStatus,
  setFilterStatus,
  hasActiveFilters,
  sortConfig,
  setSortConfig,
  onReset,
}: Props) {
  const [showFilter, setShowFilter] = useState(false);

  const activeFilterCount = Number(Boolean(filterStatus));

  const currentSort =
    sortConfig?.key === "created_at" && sortConfig?.direction === "desc"
      ? "terbaru"
      : sortConfig?.key === "tanggal_mulai" && sortConfig?.direction === "asc"
        ? "tanggal_terdekat"
        : sortConfig?.key === "nama" && sortConfig?.direction === "asc"
          ? "nama_asc"
          : sortConfig?.key === "nama" && sortConfig?.direction === "desc"
            ? "nama_desc"
            : "terbaru";

  const filterButtonActive = showFilter || hasActiveFilters;

  function handleSortChange(value: string) {
    const sortMap: Record<string, SortConfig> = {
      terbaru: {
        key: "created_at",
        direction: "desc",
      },
      tanggal_terdekat: {
        key: "tanggal_mulai",
        direction: "asc",
      },
      nama_asc: {
        key: "nama",
        direction: "asc",
      },
      nama_desc: {
        key: "nama",
        direction: "desc",
      },
    };

    const nextSort = sortMap[value];

    if (nextSort) {
      setSortConfig(nextSort);
    }
  }

  function handleReset() {
    onReset();
  }

  // Menutup panel dengan tombol Escape.
  useEffect(() => {
    if (!showFilter) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setShowFilter(false);
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showFilter]);

  return (
    <div className="mb-4 min-w-0 space-y-2">
      {/* Search dan tombol filter */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5">
        <SearchInput
          inputSize="md"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          onClear={() => setSearch("")}
          placeholder="Cari kegiatan..."
          aria-label="Cari kegiatan"
          className="h-10 rounded-xl pl-9 pr-9 text-ui-lg"
        />

        {/* Mobile: icon only */}
        <div className="sm:hidden">
          <IconButton
            type="button"
            label="Filter kegiatan"
            variant={filterButtonActive ? "primary" : "neutral"}
            size="lg"
            bordered
            onClick={() => setShowFilter((prev) => !prev)}
            aria-expanded={showFilter}
            aria-controls="kegiatan-filter-panel"
            className={filterButtonActive ? "ring-2 ring-accent-green/20" : ""}
          >
            {FILTER_ICON}
          </IconButton>
        </div>

        {/* Desktop: icon + label + jumlah filter */}
        <div className="hidden sm:block">
          <Button
            type="button"
            variant={filterButtonActive ? "secondary" : "outline"}
            size="lg"
            onClick={() => setShowFilter((prev) => !prev)}
            aria-expanded={showFilter}
            aria-controls="kegiatan-filter-panel"
            leftIcon={
              <span className="flex h-4 w-4 items-center justify-center">
                {FILTER_ICON}
              </span>
            }
            className={[
              "h-10 gap-1.5 rounded-xl px-3.5 text-ui-lg font-semibold",
              filterButtonActive ? "ring-2 ring-accent-green/20" : "",
            ].join(" ")}
          >
            <span>Filter</span>

            {activeFilterCount > 0 && (
              <span className="flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-primary-green px-1 text-ui-base font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </Button>
        </div>
      </div>

      {/* Filter aktif */}
      {(activeFilterCount > 0 || search.trim().length > 0) && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="mr-1 text-ui-lg font-medium text-secondary-text">
            Filter aktif:
          </span>

          {search.trim().length > 0 && (
            <span className="inline-flex max-w-full items-center gap-1 rounded-lg border border-border-green bg-light-green px-2 py-0.5 text-ui-lg font-medium text-hover-green">
              <span className="max-w-48 truncate">
                Cari: &ldquo;{search}&rdquo;
              </span>

              <IconButton
                type="button"
                label="Hapus filter pencarian"
                variant="ghost"
                size="sm"
                onClick={() => setSearch("")}
                className="h-4! w-4! rounded! p-0!"
              >
                <CloseIcon />
              </IconButton>
            </span>
          )}

          {filterStatus && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-border-green bg-light-green px-2 py-0.5 text-ui-lg font-medium text-hover-green">
              Status: {STATUS_LABEL_MAP[filterStatus] ?? filterStatus}
              <IconButton
                type="button"
                label="Hapus filter status"
                variant="ghost"
                size="sm"
                onClick={() => setFilterStatus("")}
                className="h-4! w-4! rounded! p-0!"
              >
                <CloseIcon />
              </IconButton>
            </span>
          )}

          <Button
            type="button"
            variant="danger-outline"
            size="sm"
            onClick={handleReset}
            className="ml-1 h-7 rounded-lg px-2.5"
          >
            Reset Semua
          </Button>
        </div>
      )}

      {/* Panel filter */}
      {showFilter && (
        <div
          id="kegiatan-filter-panel"
          className="mt-2.5 flex max-h-[48vh] flex-col overflow-hidden rounded-2xl border border-border-green bg-card-bg shadow-lg shadow-black/5"
        >
          {/* Header */}
          <div className="flex shrink-0 items-center justify-between border-b border-border-green px-4 py-2.5">
            <div>
              <h3 className="text-ui-lg font-bold text-primary-text">
                Filter Kegiatan
              </h3>
              <p className="mt-0.5 text-ui-base text-secondary-text">
                Pilih kriteria untuk menyaring data kegiatan
              </p>
            </div>

            <IconButton
              type="button"
              label="Tutup filter"
              variant="neutral"
              size="sm"
              onClick={() => setShowFilter(false)}
            >
              <CloseIcon />
            </IconButton>
          </div>

          {/* Filter options */}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3">
            <div className="grid grid-cols-1 gap-x-6 gap-y-4 lg:grid-cols-2 lg:gap-x-8">
              {/* Sorting */}
              <section className="min-w-0">
                <p className="mb-1.5 text-ui-lg font-semibold text-primary-text">
                  Urutkan
                </p>

                <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                  {SORT_OPTIONS.map((option) => (
                    <label
                      key={option.value}
                      className="flex cursor-pointer items-center gap-1.5 text-ui-lg text-secondary-text"
                    >
                      <input
                        type="radio"
                        name="kegiatan-sort"
                        value={option.value}
                        checked={currentSort === option.value}
                        onChange={() => handleSortChange(option.value)}
                        className="h-3.5 w-3.5 shrink-0 accent-primary-green"
                      />
                      {option.label}
                    </label>
                  ))}
                </div>
              </section>

              {/* Status */}
              <section className="min-w-0 border-t border-border-green pt-3 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                <p className="mb-1.5 text-ui-lg font-semibold text-primary-text">
                  Status
                </p>

                <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                  {STATUS_OPTIONS.map((option) => (
                    <label
                      key={option.value || "semua"}
                      className="flex cursor-pointer items-center gap-1.5 text-ui-lg text-secondary-text"
                    >
                      <input
                        type="radio"
                        name="kegiatan-status"
                        value={option.value}
                        checked={filterStatus === option.value}
                        onChange={() => setFilterStatus(option.value)}
                        className="h-3.5 w-3.5 shrink-0 accent-primary-green"
                      />
                      {option.label}
                    </label>
                  ))}
                </div>
              </section>
            </div>
          </div>

          {/* Footer */}
          <div className="flex shrink-0 items-center justify-between border-t border-border-green bg-card-bg px-4 py-2.5">
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={handleReset}
              className="px-2 text-secondary-text underline underline-offset-2"
            >
              Reset filter
            </Button>

            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => setShowFilter(false)}
            >
              Selesai
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
