"use client";

import { useMemo, useState } from "react";

import {
  DESA_OPTIONS,
  KELOMPOK_BY_DESA,
  KELAS_OPTIONS,
} from "../../../backend/mudamudi/constants";

import { Button, SearchInput, IconButton, CloseIcon } from "../../common";

type BulanOption = {
  value: string;
  label: string;
};

type Props = {
  search: string;
  selectedMonth: string;
  selectedKegiatan: string;
  selectedDesa: string;
  selectedKelompok: string;
  selectedKelas: string;
  kegiatan: {
    id: number;
    nama: string;
    tanggal_mulai: string;
  }[];
  bulanOptions: BulanOption[];
  mudamudi: unknown[];
  adminDesa: string | null;
  onSearchChange: (value: string) => void;
  onMonthChange: (value: string) => void;
  onKegiatanChange: (value: string) => void;
  onDesaChange: (value: string) => void;
  onKelompokChange: (value: string) => void;
  onKelasChange: (value: string) => void;
};

type Desa = keyof typeof KELOMPOK_BY_DESA;

const DESA_LIST: Desa[] = DESA_OPTIONS.filter(
  (desa): desa is Desa => desa in KELOMPOK_BY_DESA,
);

const KELOMPOK_LIST: string[] = Array.from(
  new Set<string>(
    Object.values(KELOMPOK_BY_DESA).flatMap((kelompok) => [...kelompok]),
  ),
).sort((a, b) => a.localeCompare(b, "id"));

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

const CHEVRON_ICON = (
  <svg
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    aria-hidden="true"
  >
    <path d="m5 7.5 5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

function isDesa(value: string): value is Desa {
  return value in KELOMPOK_BY_DESA;
}

export default function RekapitulasiFilter({
  search,
  selectedMonth,
  selectedKegiatan,
  selectedDesa,
  selectedKelompok,
  selectedKelas,
  kegiatan,
  bulanOptions,
  adminDesa,
  onSearchChange,
  onMonthChange,
  onKegiatanChange,
  onDesaChange,
  onKelompokChange,
  onKelasChange,
}: Props) {
  const [showFilter, setShowFilter] = useState(false);

  const isSuperAdmin = adminDesa === null;

  const desaOptions = useMemo(() => DESA_LIST, []);

  const kelompokOptions = useMemo<string[]>(() => {
    const desaAktif = selectedDesa || adminDesa || "";

    if (desaAktif && isDesa(desaAktif)) {
      return [...KELOMPOK_BY_DESA[desaAktif]];
    }

    if (!isSuperAdmin) {
      return [];
    }

    return KELOMPOK_LIST;
  }, [selectedDesa, isSuperAdmin, adminDesa]);

  const filteredKegiatan = useMemo(
    () =>
      [...kegiatan].sort(
        (a, b) => b.tanggal_mulai.localeCompare(a.tanggal_mulai) || b.id - a.id,
      ),
    [kegiatan],
  );

  const activeFilterCount = [
    isSuperAdmin && selectedDesa,
    selectedKelompok,
    selectedKelas,
  ].filter(Boolean).length;

  const hasActiveFilter = activeFilterCount > 0;
  const hasSearch = search.trim().length > 0;

  const filterButtonActive =
    showFilter || hasActiveFilter || Boolean(selectedMonth || selectedKegiatan);

  const selectClass =
    "h-10 w-full min-w-0 appearance-none rounded-xl border border-border-green bg-card-bg px-3 pr-9 text-ui-sm text-primary-text outline-none transition-colors focus:border-primary-green focus:ring-2 focus:ring-accent-green/20";

  const optionClass =
    "flex min-w-0 cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-ui-sm text-secondary-text transition-colors hover:bg-hover-green";

  const sectionTitleClass =
    "mb-2.5 text-ui-sm font-semibold uppercase tracking-wide text-secondary-text";

  const sectionClass =
    "min-w-0 border-t border-border-green pt-3 first:border-t-0 first:pt-0";

  function handleDesaChange(value: string) {
    onDesaChange(value);

    if (!value || !selectedKelompok) return;

    if (!isDesa(value)) {
      onKelompokChange("");
      return;
    }

    const kelompokDesa: readonly string[] = KELOMPOK_BY_DESA[value];

    if (!kelompokDesa.includes(selectedKelompok)) {
      onKelompokChange("");
    }
  }

  function handleReset() {
    onDesaChange(isSuperAdmin ? "" : (adminDesa ?? ""));
    onKelompokChange("");
    onKelasChange("");
  }

  function removeChip(setter: (value: string) => void) {
    setter("");
  }

  function renderMonthSelect() {
    return (
      <div className="relative min-w-0">
        <select
          value={selectedMonth}
          onChange={(event) => onMonthChange(event.target.value)}
          aria-label="Filter bulan"
          className={selectClass}
        >
          <option value="">Semua bulan</option>

          {bulanOptions.map((bulan) => (
            <option key={bulan.value} value={bulan.value}>
              {bulan.label}
            </option>
          ))}
        </select>

        <span className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary-text">
          {CHEVRON_ICON}
        </span>
      </div>
    );
  }

  function renderKegiatanSelect() {
    return (
      <div className="relative min-w-0">
        <select
          value={selectedKegiatan}
          onChange={(event) => onKegiatanChange(event.target.value)}
          aria-label="Filter kegiatan"
          className={selectClass}
        >
          <option value="">Semua kegiatan</option>

          {filteredKegiatan.map((item) => (
            <option key={item.id} value={String(item.id)}>
              {item.nama}
            </option>
          ))}
        </select>

        <span className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary-text">
          {CHEVRON_ICON}
        </span>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-2.5">
      {/* Toolbar */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 lg:grid-cols-[minmax(180px,1fr)_minmax(140px,0.65fr)_minmax(190px,1.15fr)_auto] lg:gap-2.5">
        {/* Search */}
        <div className="min-w-0">
          <SearchInput
            inputSize="md"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            onClear={() => onSearchChange("")}
            placeholder="Cari nama Generus..."
            aria-label="Cari nama Generus"
            className="h-10 w-full rounded-xl pl-9 pr-9 text-ui-sm"
          />
        </div>

        {/* Filter bulan: desktop */}
        <div className="hidden min-w-0 lg:block">{renderMonthSelect()}</div>

        {/* Filter kegiatan: desktop */}
        <div className="hidden min-w-0 lg:block">{renderKegiatanSelect()}</div>

        {/* Tombol filter mobile */}
        <div className="lg:hidden">
          <IconButton
            type="button"
            label={showFilter ? "Tutup filter" : "Buka filter"}
            variant={filterButtonActive ? "primary" : "neutral"}
            size="lg"
            bordered
            onClick={() => setShowFilter((prev) => !prev)}
            aria-expanded={showFilter}
            aria-controls="rekap-filter-panel"
            className="h-10 w-10 rounded-xl"
          >
            {FILTER_ICON}
          </IconButton>
        </div>

        {/* Tombol filter desktop */}
        <div className="hidden lg:block">
          <Button
            type="button"
            variant={filterButtonActive ? "secondary" : "outline"}
            size="lg"
            onClick={() => setShowFilter((prev) => !prev)}
            aria-expanded={showFilter}
            aria-controls="rekap-filter-panel"
            leftIcon={
              <span className="flex h-4 w-4 items-center justify-center">
                {FILTER_ICON}
              </span>
            }
            className={[
              "h-10 gap-1.5 rounded-xl px-3.5 text-ui-sm font-semibold",
              filterButtonActive ? "ring-2 ring-accent-green/20" : "",
            ].join(" ")}
          >
            Filter
            {activeFilterCount > 0 && (
              <span className="flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-primary-green px-1 text-ui-base font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </Button>
        </div>
      </div>

      {/* Active filter chips */}
      {(hasActiveFilter || hasSearch) && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-ui-xs font-medium text-secondary-text">
            Aktif:
          </span>

          {hasSearch && (
            <span className="inline-flex max-w-full items-center gap-1 rounded-lg border border-border-green bg-light-green px-2 py-0.5 text-ui-xs font-medium text-hover-green">
              <span className="min-w-0 truncate">
                Cari: &ldquo;{search}&rdquo;
              </span>

              <IconButton
                label="Hapus pencarian"
                variant="ghost"
                size="sm"
                onClick={() => removeChip(onSearchChange)}
                className="h-4! w-4! shrink-0 rounded! p-0!"
              >
                <CloseIcon />
              </IconButton>
            </span>
          )}

          {isSuperAdmin && selectedDesa && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-border-green bg-light-green px-2 py-0.5 text-ui-xs font-medium text-hover-green">
              Desa: {selectedDesa}
              <IconButton
                label="Hapus filter desa"
                variant="ghost"
                size="sm"
                onClick={() => handleDesaChange("")}
                className="h-4! w-4! rounded! p-0!"
              >
                <CloseIcon />
              </IconButton>
            </span>
          )}

          {selectedKelompok && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-border-green bg-light-green px-2 py-0.5 text-ui-xs font-medium text-hover-green">
              Kelompok: {selectedKelompok}
              <IconButton
                label="Hapus filter kelompok"
                variant="ghost"
                size="sm"
                onClick={() => removeChip(onKelompokChange)}
                className="h-4! w-4! rounded! p-0!"
              >
                <CloseIcon />
              </IconButton>
            </span>
          )}

          {selectedKelas && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-border-green bg-light-green px-2 py-0.5 text-ui-xs font-medium text-hover-green">
              Kelas: {selectedKelas}
              <IconButton
                label="Hapus filter kelas"
                variant="ghost"
                size="sm"
                onClick={() => removeChip(onKelasChange)}
                className="h-4! w-4! rounded! p-0!"
              >
                <CloseIcon />
              </IconButton>
            </span>
          )}

          {hasActiveFilter && (
            <Button
              type="button"
              variant="danger-outline"
              size="sm"
              onClick={handleReset}
              className="ml-1 h-7 rounded-lg px-2.5 text-ui-xs"
            >
              Reset
            </Button>
          )}
        </div>
      )}

      {/* Filter panel */}
      {showFilter && (
        <div
          id="rekap-filter-panel"
          className="flex max-h-[65vh] flex-col overflow-hidden rounded-2xl border border-border-green bg-card-bg shadow-lg shadow-black/5"
        >
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border-green px-3 py-3 sm:px-4">
            <div className="min-w-0">
              <h3 className="text-ui-sm font-bold text-primary-text">
                Filter Rekapitulasi
              </h3>

              <p className="mt-0.5 text-ui-xs text-secondary-text">
                Atur kriteria data yang ingin ditampilkan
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

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3 sm:px-4">
            {/* Bulan dan kegiatan hanya muncul di panel mobile */}
            <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:hidden">
              <div className="min-w-0">
                <label className="mb-1.5 block text-ui-xs font-semibold text-secondary-text">
                  Bulan
                </label>
                {renderMonthSelect()}
              </div>

              <div className="min-w-0">
                <label className="mb-1.5 block text-ui-xs font-semibold text-secondary-text">
                  Kegiatan
                </label>
                {renderKegiatanSelect()}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-4">
              {/* Desa */}
              <section className={sectionClass}>
                <p className={sectionTitleClass}>Desa</p>

                {isSuperAdmin ? (
                  <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
                    {desaOptions.map((desa) => (
                      <label key={desa} className={optionClass}>
                        <input
                          type="radio"
                          name="rekap-desa"
                          checked={selectedDesa === desa}
                          onChange={() => handleDesaChange(desa)}
                          className="h-3.5 w-3.5 shrink-0 accent-primary-green"
                        />
                        <span className="truncate">{desa}</span>
                      </label>
                    ))}

                    <label className={optionClass}>
                      <input
                        type="radio"
                        name="rekap-desa"
                        checked={!selectedDesa}
                        onChange={() => handleDesaChange("")}
                        className="h-3.5 w-3.5 shrink-0 accent-primary-green"
                      />
                      Semua desa
                    </label>
                  </div>
                ) : (
                  <div className="rounded-lg border border-border-green bg-light-green px-3 py-2">
                    <p className="text-ui-sm font-semibold text-primary-green">
                      {adminDesa || "-"}
                    </p>

                    <p className="mt-0.5 text-ui-xs text-primary-green/70">
                      Mengikuti wilayah akun
                    </p>
                  </div>
                )}
              </section>

              {/* Kelompok */}
              <section className={sectionClass}>
                <p className={sectionTitleClass}>Kelompok</p>

                <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
                  {kelompokOptions.map((kelompok) => (
                    <label key={kelompok} className={optionClass}>
                      <input
                        type="radio"
                        name="rekap-kelompok"
                        checked={selectedKelompok === kelompok}
                        onChange={() => onKelompokChange(kelompok)}
                        className="h-3.5 w-3.5 shrink-0 accent-primary-green"
                      />
                      <span className="truncate">{kelompok}</span>
                    </label>
                  ))}

                  <label className={optionClass}>
                    <input
                      type="radio"
                      name="rekap-kelompok"
                      checked={!selectedKelompok}
                      onChange={() => onKelompokChange("")}
                      className="h-3.5 w-3.5 shrink-0 accent-primary-green"
                    />
                    Semua kelompok
                  </label>
                </div>
              </section>

              {/* Kelas */}
              <section className={sectionClass}>
                <p className={sectionTitleClass}>Kelas</p>

                <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
                  {KELAS_OPTIONS.map((kelas) => (
                    <label key={kelas} className={optionClass}>
                      <input
                        type="radio"
                        name="rekap-kelas"
                        checked={selectedKelas === kelas}
                        onChange={() => onKelasChange(kelas)}
                        className="h-3.5 w-3.5 shrink-0 accent-primary-green"
                      />
                      <span className="truncate">{kelas}</span>
                    </label>
                  ))}

                  <label className={optionClass}>
                    <input
                      type="radio"
                      name="rekap-kelas"
                      checked={!selectedKelas}
                      onChange={() => onKelasChange("")}
                      className="h-3.5 w-3.5 shrink-0 accent-primary-green"
                    />
                    Semua kelas
                  </label>
                </div>
              </section>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-between border-t border-border-green bg-card-bg px-3 py-2.5 sm:px-4">
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={handleReset}
              className="px-2 text-ui-xs text-secondary-text underline underline-offset-2"
            >
              Reset Filter
            </Button>

            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => setShowFilter(false)}
              className="text-ui-xs"
            >
              Terapkan
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
