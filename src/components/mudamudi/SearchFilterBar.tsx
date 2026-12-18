"use client";

import { useState } from "react";
import {
  DESA_OPTIONS,
  JENJANG_OPTIONS,
  KELAS_OPTIONS,
  KELOMPOK_BY_DESA,
  JENIS_KELAMIN_OPTIONS,
  ASAL_PESERTA_OPTIONS,
} from "../../backend/mudamudi/constants";
import type { SortConfig, SortKey } from "../../backend/mudamudi/types";
import { Button, SearchInput, IconButton, CloseIcon } from "../common";

type SortOption = {
  label: string;
  key: SortKey;
  direction: "asc" | "desc";
};

type Props = {
  search: string;
  setSearch: (v: string) => void;
  filterDesa: string[];
  setFilterDesa: (v: string[]) => void;
  filterKelompok: string[];
  setFilterKelompok: (v: string[]) => void;
  filterJenisKelamin: string[];
  setFilterJenisKelamin: (v: string[]) => void;
  filterAsalPeserta: string[];
  setFilterAsalPeserta: (v: string[]) => void;
  filterJenjang: string[];
  setFilterJenjang: (v: string[]) => void;
  filterKelas: string[];
  setFilterKelas: (v: string[]) => void;
  hasActiveFilters: boolean;
  sortConfig: SortConfig;
  setSortConfig: (config: SortConfig) => void;
  onReset: () => void;
  adminDesa: string | null;
};

const SORT_OPTIONS: SortOption[] = [
  {
    label: "Terbaru",
    key: "created_at",
    direction: "desc",
  },
  {
    label: "Nama A - Z",
    key: "nama",
    direction: "asc",
  },
  {
    label: "Nama Z - A",
    key: "nama",
    direction: "desc",
  },
];

const KELOMPOK_OPTIONS_BY_DESA: Record<string, readonly string[]> =
  KELOMPOK_BY_DESA;

const ALL_KELOMPOK_OPTIONS = Object.values(KELOMPOK_OPTIONS_BY_DESA).flat();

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
  filterDesa,
  setFilterDesa,
  filterKelompok,
  setFilterKelompok,
  filterJenisKelamin,
  setFilterJenisKelamin,
  filterAsalPeserta,
  setFilterAsalPeserta,
  filterJenjang,
  setFilterJenjang,
  filterKelas,
  setFilterKelas,
  sortConfig,
  setSortConfig,
  hasActiveFilters,
  onReset,
  adminDesa,
}: Props) {
  const [showFilter, setShowFilter] = useState(false);

  const isSuperAdmin = adminDesa === null;

  const kelompokOptions = isSuperAdmin
    ? filterDesa.length > 0
      ? filterDesa.flatMap((desa) => KELOMPOK_OPTIONS_BY_DESA[desa] ?? [])
      : [...ALL_KELOMPOK_OPTIONS]
    : [...(KELOMPOK_OPTIONS_BY_DESA[adminDesa] ?? [])];

  const uniqueKelompokOptions = [...new Set(kelompokOptions)];

  const activeFilterCount =
    filterDesa.length +
    filterKelompok.length +
    filterJenisKelamin.length +
    filterAsalPeserta.length +
    filterJenjang.length +
    filterKelas.length;

  const checkboxClass = "h-3.5 w-3.5 shrink-0 rounded accent-primary-green";

  const optionClass =
    "flex cursor-pointer items-center gap-1.5 text-ui-lg text-secondary-text";

  const sectionTitleClass = "mb-1.5 text-ui-lg font-semibold text-primary-text";

  const sectionClass =
    "min-w-0 border-t border-border-green pt-3 first:border-t-0 first:pt-0";

  const optionGridClass =
    "grid grid-cols-2 gap-x-3 gap-y-2 lg:grid-cols-3 2xl:grid-cols-4";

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

  function handleDesaChange(desa: string) {
    const nextDesa = filterDesa.includes(desa)
      ? filterDesa.filter((item) => item !== desa)
      : [...filterDesa, desa];

    setFilterDesa(nextDesa);

    if (isSuperAdmin) {
      const allowedKelompok =
        nextDesa.length > 0
          ? nextDesa.flatMap((item) => KELOMPOK_OPTIONS_BY_DESA[item] ?? [])
          : ALL_KELOMPOK_OPTIONS;

      setFilterKelompok(
        filterKelompok.filter((kelompok) => allowedKelompok.includes(kelompok)),
      );
    }
  }

  function removeChip(
    value: string,
    current: string[],
    setter: (values: string[]) => void,
  ) {
    setter(current.filter((item) => item !== value));
  }

  function renderChips(
    label: string,
    values: string[],
    setter: (values: string[]) => void,
  ) {
    return values.map((value) => (
      <span
        key={`${label}-${value}`}
        className="inline-flex items-center gap-1 rounded-lg border border-border-green bg-light-green px-2 py-0.5 text-ui-lg font-medium text-hover-green"
      >
        {label}: {value}
        <IconButton
          label={`Hapus filter ${label} ${value}`}
          variant="ghost"
          size="sm"
          onClick={() => removeChip(value, values, setter)}
          className="h-4! w-4! rounded! p-0!"
        >
          <CloseIcon />
        </IconButton>
      </span>
    ));
  }

  function handleReset() {
    onReset();
  }

  const filterButtonActive = showFilter || hasActiveFilters;

  return (
    <div className="mb-4 min-w-0 space-y-2">
      {/* Search dan tombol filter */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5">
        <SearchInput
          inputSize="md"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          onClear={() => setSearch("")}
          placeholder="Cari nama Generus..."
          aria-label="Cari nama Generus"
          className="h-10 rounded-xl pl-9 pr-9 text-ui-lg"
        />

        {/* Mobile: icon-only, tepat di tengah */}
        <div className="sm:hidden">
          <IconButton
            type="button"
            label="Filter data Generus"
            variant={filterButtonActive ? "primary" : "neutral"}
            size="lg"
            bordered
            onClick={() => setShowFilter((prev) => !prev)}
            aria-expanded={showFilter}
            aria-controls="mudamudi-filter-panel"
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
            aria-controls="mudamudi-filter-panel"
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

          {search.trim() && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-border-green bg-light-green px-2 py-0.5 text-ui-lg font-medium text-hover-green">
              Cari: &ldquo;{search}&rdquo;
              <IconButton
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

          {renderChips("Desa", filterDesa, setFilterDesa)}
          {renderChips("Kelompok", filterKelompok, setFilterKelompok)}
          {renderChips(
            "Jenis Kelamin",
            filterJenisKelamin,
            setFilterJenisKelamin,
          )}
          {renderChips("Asal", filterAsalPeserta, setFilterAsalPeserta)}
          {renderChips("Jenjang", filterJenjang, setFilterJenjang)}
          {renderChips("Kelas", filterKelas, setFilterKelas)}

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
          id="mudamudi-filter-panel"
          className="mt-2.5 flex max-h-[48vh] flex-col overflow-hidden rounded-2xl border border-border-green bg-card-bg shadow-lg shadow-black/5"
        >
          {/* Header */}
          <div className="flex shrink-0 items-center justify-between border-b border-border-green px-4 py-2.5">
            <div>
              <h3 className="text-ui-lg font-bold text-primary-text">
                Filter Data Generus
              </h3>
              <p className="mt-0.5 text-ui-base text-secondary-text">
                Pilih satu atau beberapa kriteria filter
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
            <div className="grid grid-cols-1 gap-x-6 gap-y-4 lg:grid-cols-2 lg:gap-x-8">
              <div className="min-w-0 space-y-3">
                {/* Urutkan */}
                <section className={sectionClass}>
                  <p className={sectionTitleClass}>Urutkan</p>

                  <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                    {SORT_OPTIONS.map((option) => (
                      <label key={option.label} className={optionClass}>
                        <input
                          type="radio"
                          name="mudamudi-sort"
                          checked={
                            sortConfig?.key === option.key &&
                            sortConfig?.direction === option.direction
                          }
                          onChange={() =>
                            setSortConfig({
                              key: option.key,
                              direction: option.direction,
                            })
                          }
                          className="h-3.5 w-3.5 shrink-0 accent-primary-green"
                        />
                        {option.label}
                      </label>
                    ))}
                  </div>
                </section>

                {/* Desa */}
                <section className={sectionClass}>
                  <p className={sectionTitleClass}>Desa</p>

                  {isSuperAdmin ? (
                    <div className={optionGridClass}>
                      {DESA_OPTIONS.map((desa) => (
                        <label key={desa} className={optionClass}>
                          <input
                            type="checkbox"
                            checked={filterDesa.includes(desa)}
                            onChange={() => handleDesaChange(desa)}
                            className={checkboxClass}
                          />
                          {desa}
                        </label>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-lg border border-border-green bg-light-green px-3 py-2">
                      <p className="text-ui-lg font-semibold text-primary-green">
                        {adminDesa}
                      </p>
                      <p className="mt-0.5 text-ui-sm text-primary-green/70">
                        Mengikuti wilayah akun
                      </p>
                    </div>
                  )}
                </section>

                {/* Kelompok */}
                <section className={sectionClass}>
                  <p className={sectionTitleClass}>Kelompok</p>

                  <div className={optionGridClass}>
                    {uniqueKelompokOptions.map((kelompok) => (
                      <label key={kelompok} className={optionClass}>
                        <input
                          type="checkbox"
                          checked={filterKelompok.includes(kelompok)}
                          onChange={() =>
                            toggleArrayValue(
                              kelompok,
                              filterKelompok,
                              setFilterKelompok,
                            )
                          }
                          className={checkboxClass}
                        />
                        <span>{kelompok}</span>
                      </label>
                    ))}
                  </div>
                </section>
              </div>

              <div className="min-w-0 space-y-3 border-t border-border-green pt-3 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                {/* Asal peserta */}
                <section className={sectionClass}>
                  <p className={sectionTitleClass}>Asal Peserta</p>

                  <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                    {ASAL_PESERTA_OPTIONS.map((asal) => (
                      <label key={asal} className={optionClass}>
                        <input
                          type="checkbox"
                          checked={filterAsalPeserta.includes(asal)}
                          onChange={() =>
                            toggleArrayValue(
                              asal,
                              filterAsalPeserta,
                              setFilterAsalPeserta,
                            )
                          }
                          className={checkboxClass}
                        />
                        {asal}
                      </label>
                    ))}
                  </div>
                </section>

                {/* Jenis kelamin */}
                <section className={sectionClass}>
                  <p className={sectionTitleClass}>Jenis Kelamin</p>

                  <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                    {JENIS_KELAMIN_OPTIONS.map((jk) => (
                      <label key={jk} className={optionClass}>
                        <input
                          type="checkbox"
                          checked={filterJenisKelamin.includes(jk)}
                          onChange={() =>
                            toggleArrayValue(
                              jk,
                              filterJenisKelamin,
                              setFilterJenisKelamin,
                            )
                          }
                          className={checkboxClass}
                        />
                        {jk}
                      </label>
                    ))}
                  </div>
                </section>

                {/* Jenjang */}
                <section className={sectionClass}>
                  <p className={sectionTitleClass}>Jenjang</p>

                  <div className={optionGridClass}>
                    {JENJANG_OPTIONS.map((jenjang) => (
                      <label key={jenjang} className={optionClass}>
                        <input
                          type="checkbox"
                          checked={filterJenjang.includes(jenjang)}
                          onChange={() =>
                            toggleArrayValue(
                              jenjang,
                              filterJenjang,
                              setFilterJenjang,
                            )
                          }
                          className={checkboxClass}
                        />
                        <span>{jenjang}</span>
                      </label>
                    ))}
                  </div>
                </section>

                {/* Kelas */}
                <section className={sectionClass}>
                  <p className={sectionTitleClass}>Kelas</p>

                  <div className={optionGridClass}>
                    {KELAS_OPTIONS.map((kelas) => (
                      <label key={kelas} className={optionClass}>
                        <input
                          type="checkbox"
                          checked={filterKelas.includes(kelas)}
                          onChange={() =>
                            toggleArrayValue(kelas, filterKelas, setFilterKelas)
                          }
                          className={checkboxClass}
                        />
                        <span>{kelas}</span>
                      </label>
                    ))}
                  </div>
                </section>
              </div>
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
