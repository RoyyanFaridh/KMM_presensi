"use client";

import { useState } from "react";

import { Button, SearchInput, IconButton, CloseIcon } from "../../common";

type Props = {
  search: string;
  onSearchChange: (value: string) => void;

  selectedDesa: string[];
  onDesaChange: (value: string[]) => void;
  desaOptions: string[];

  selectedKelompok: string[];
  onKelompokChange: (value: string[]) => void;
  kelompokOptions: string[];

  selectedKelas: string[];
  onKelasChange: (value: string[]) => void;
  kelasOptions: string[];

  selectedJenjang: string[];
  onJenjangChange: (value: string[]) => void;
  jenjangOptions: string[];

  selectedAsalPeserta: string[];
  onAsalPesertaChange: (value: string[]) => void;
  asalPesertaOptions: string[];

  selectedStatus: string[];
  onStatusChange: (value: string[]) => void;
  statusOptions: string[];

  onReset: () => void;
};

type FilterSectionProps = {
  label: string;
  options: string[];
  selected: string[];
  onChange: (value: string[]) => void;
};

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

const CHECKBOX_CLASS = "h-3.5 w-3.5 shrink-0 rounded accent-primary-green";

const OPTION_CLASS =
  "flex min-w-0 cursor-pointer items-center gap-2 text-ui-lg text-secondary-text";

const SECTION_CLASS =
  "min-w-0 border-t border-border-green pt-3 first:border-t-0 first:pt-0";

const SECTION_TITLE_CLASS = "mb-2 text-ui-lg font-semibold text-primary-text";

const OPTION_GRID_CLASS = "grid grid-cols-2 gap-x-3 gap-y-2 sm:grid-cols-3";

function toggleArrayValue(
  value: string,
  current: string[],
  setter: (values: string[]) => void,
) {
  setter(
    current.includes(value)
      ? current.filter((item) => item !== value)
      : [...current, value],
  );
}

function FilterSection({
  label,
  options,
  selected,
  onChange,
}: FilterSectionProps) {
  return (
    <section className={SECTION_CLASS}>
      <p className={SECTION_TITLE_CLASS}>{label}</p>

      {options.length === 0 ? (
        <p className="text-ui-sm text-secondary-text">
          Tidak ada pilihan tersedia.
        </p>
      ) : (
        <div className={OPTION_GRID_CLASS}>
          {options.map((option) => (
            <label key={option} className={OPTION_CLASS}>
              <input
                type="checkbox"
                checked={selected.includes(option)}
                onChange={() => toggleArrayValue(option, selected, onChange)}
                className={CHECKBOX_CLASS}
              />

              <span className="min-w-0 truncate">{option}</span>
            </label>
          ))}
        </div>
      )}
    </section>
  );
}

function FilterChips({
  label,
  values,
  onRemove,
}: {
  label: string;
  values: string[];
  onRemove: (value: string) => void;
}) {
  return (
    <>
      {values.map((value) => (
        <span
          key={`${label}-${value}`}
          className="inline-flex max-w-full items-center gap-1 rounded-lg border border-border-green bg-light-green px-2 py-0.5 text-ui-sm font-medium text-hover-green"
        >
          <span className="min-w-0 truncate">
            {label}: {value}
          </span>

          <IconButton
            label={`Hapus filter ${label} ${value}`}
            variant="ghost"
            size="sm"
            onClick={() => onRemove(value)}
            className="h-4! w-4! shrink-0 rounded! p-0!"
          >
            <CloseIcon />
          </IconButton>
        </span>
      ))}
    </>
  );
}

export default function MonitoringFilters({
  search,
  onSearchChange,

  selectedDesa,
  onDesaChange,
  desaOptions,

  selectedKelompok,
  onKelompokChange,
  kelompokOptions,

  selectedKelas,
  onKelasChange,
  kelasOptions,

  selectedJenjang,
  onJenjangChange,
  jenjangOptions,

  selectedAsalPeserta,
  onAsalPesertaChange,
  asalPesertaOptions,

  selectedStatus,
  onStatusChange,
  statusOptions,

  onReset,
}: Props) {
  const [showFilter, setShowFilter] = useState(false);

  const activeFilterCount = [
    selectedDesa,
    selectedKelompok,
    selectedKelas,
    selectedJenjang,
    selectedAsalPeserta,
    selectedStatus,
  ].filter((selected) => selected.length > 0).length;

  const hasActiveFilter = activeFilterCount > 0;
  const hasActiveSearch = search.trim().length > 0;
  const hasActiveCriteria = hasActiveFilter || hasActiveSearch;

  const filterButtonActive = showFilter || hasActiveFilter;

  function handleRemove(
    value: string,
    current: string[],
    setter: (values: string[]) => void,
  ) {
    setter(current.filter((item) => item !== value));
  }

  return (
    <div className="min-w-0 space-y-2">
      {/* Search dan tombol filter */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5">
        <SearchInput
          inputSize="md"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          onClear={() => onSearchChange("")}
          placeholder="Cari nama Generus..."
          aria-label="Cari nama Generus"
          className="h-10 min-w-0 rounded-xl pl-9 pr-9 text-ui-lg"
        />

        {/* Mobile */}
        <div className="sm:hidden">
          <IconButton
            type="button"
            label="Filter monitoring"
            variant={filterButtonActive ? "primary" : "neutral"}
            size="lg"
            bordered
            onClick={() => setShowFilter((prev) => !prev)}
            aria-expanded={showFilter}
            aria-controls="monitoring-filter-panel"
            className={filterButtonActive ? "ring-2 ring-accent-green/20" : ""}
          >
            {FILTER_ICON}
          </IconButton>
        </div>

        {/* Desktop */}
        <div className="hidden sm:block">
          <Button
            type="button"
            variant={filterButtonActive ? "secondary" : "outline"}
            size="lg"
            onClick={() => setShowFilter((prev) => !prev)}
            aria-expanded={showFilter}
            aria-controls="monitoring-filter-panel"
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
      {hasActiveCriteria && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="mr-1 text-ui-sm font-medium text-secondary-text">
            Filter aktif:
          </span>

          {hasActiveSearch && (
            <span className="inline-flex max-w-full items-center gap-1 rounded-lg border border-border-green bg-light-green px-2 py-0.5 text-ui-sm font-medium text-hover-green">
              <span className="min-w-0 truncate">
                Cari: &ldquo;{search}&rdquo;
              </span>

              <IconButton
                label="Hapus pencarian"
                variant="ghost"
                size="sm"
                onClick={() => onSearchChange("")}
                className="h-4! w-4! shrink-0 rounded! p-0!"
              >
                <CloseIcon />
              </IconButton>
            </span>
          )}

          <FilterChips
            label="Desa"
            values={selectedDesa}
            onRemove={(value) =>
              handleRemove(value, selectedDesa, onDesaChange)
            }
          />

          <FilterChips
            label="Kelompok"
            values={selectedKelompok}
            onRemove={(value) =>
              handleRemove(value, selectedKelompok, onKelompokChange)
            }
          />

          <FilterChips
            label="Kelas"
            values={selectedKelas}
            onRemove={(value) =>
              handleRemove(value, selectedKelas, onKelasChange)
            }
          />

          <FilterChips
            label="Jenjang"
            values={selectedJenjang}
            onRemove={(value) =>
              handleRemove(value, selectedJenjang, onJenjangChange)
            }
          />

          <FilterChips
            label="Asal Peserta"
            values={selectedAsalPeserta}
            onRemove={(value) =>
              handleRemove(value, selectedAsalPeserta, onAsalPesertaChange)
            }
          />

          <FilterChips
            label="Status"
            values={selectedStatus}
            onRemove={(value) =>
              handleRemove(value, selectedStatus, onStatusChange)
            }
          />

          <Button
            type="button"
            variant="danger-outline"
            size="sm"
            onClick={onReset}
            className="ml-1 h-7 rounded-lg px-2.5"
          >
            Reset Semua
          </Button>
        </div>
      )}

      {/* Panel filter */}
      {showFilter && (
        <div
          id="monitoring-filter-panel"
          className="mt-2.5 flex max-h-[48vh] min-w-0 flex-col overflow-hidden rounded-2xl border border-border-green bg-card-bg shadow-lg shadow-black/5"
        >
          {/* Header */}
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border-green px-4 py-2.5">
            <div className="min-w-0">
              <h3 className="text-ui-lg font-bold text-primary-text">
                Filter Monitoring
              </h3>

              <p className="mt-0.5 text-ui-sm text-secondary-text">
                Pilih satu atau beberapa kriteria filter.
              </p>
            </div>

            <IconButton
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
            <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              <div className="min-w-0 space-y-3">
                <FilterSection
                  label="Desa"
                  options={desaOptions}
                  selected={selectedDesa}
                  onChange={onDesaChange}
                />

                <FilterSection
                  label="Kelompok"
                  options={kelompokOptions}
                  selected={selectedKelompok}
                  onChange={onKelompokChange}
                />

                <FilterSection
                  label="Kelas"
                  options={kelasOptions}
                  selected={selectedKelas}
                  onChange={onKelasChange}
                />
              </div>

              <div className="min-w-0 space-y-3 border-t border-border-green pt-3 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
                <FilterSection
                  label="Jenjang"
                  options={jenjangOptions}
                  selected={selectedJenjang}
                  onChange={onJenjangChange}
                />

                <FilterSection
                  label="Asal Peserta"
                  options={asalPesertaOptions}
                  selected={selectedAsalPeserta}
                  onChange={onAsalPesertaChange}
                />

                <FilterSection
                  label="Status Presensi"
                  options={statusOptions}
                  selected={selectedStatus}
                  onChange={onStatusChange}
                />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border-green bg-card-bg px-4 py-2.5">
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={onReset}
              disabled={!hasActiveCriteria}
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
