"use client";

import { useMemo, useState } from "react";

import {
  ModalWrapper,
  Button,
  IconButton,
  CheckboxGroup,
  CloseIcon,
  InfoIcon,
  DownloadIcon,
} from "../../common";

import {
  DESA_OPTIONS,
  KELOMPOK_BY_DESA,
  KELAS_OPTIONS,
} from "../../../backend/mudamudi/constants";

import type { RekapitulasiKegiatan } from "../../../backend/presensi/types";

// ─── Types ────────────────────────────────────────────────────────────────────

export type ExportFilters = {
  bulan: string;
  kegiatanId: string;
  desa: string[];
  kelompok: string[];
  kelas: string[];
  search: string;
};

type Option = {
  value: string;
  label: string;
};

type Props = {
  adminDesa: string | null;
  filters: ExportFilters;
  bulanOptions: Option[];
  kegiatanOptions: RekapitulasiKegiatan[];
  onFiltersChange: (filters: ExportFilters) => void;
  onClose: () => void;
  onExport: (filters: ExportFilters) => Promise<void>;
};

// ─── Constants ────────────────────────────────────────────────────────────────

const INPUT_CLASS =
  "mt-1.5 h-9 w-full rounded-lg border border-border-green bg-white px-3 text-ui-base text-primary-text outline-none transition placeholder:text-secondary-text hover:border-accent-green focus:border-primary-green focus:ring-2 focus:ring-light-green disabled:cursor-not-allowed disabled:bg-main-bg disabled:text-secondary-text";

const LABEL_CLASS =
  "block text-ui-sm font-semibold tracking-wide text-secondary-text";

const EMPTY_FILTERS: ExportFilters = {
  bulan: "",
  kegiatanId: "",
  desa: [],
  kelompok: [],
  kelas: [],
  search: "",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatBulan(tanggal: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(`${tanggal}T00:00:00+07:00`));
}

function toCheckboxOptions(options: readonly string[]) {
  return options.map((option) => ({
    value: option,
    label: option,
  }));
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function RekapitulasiExportModal({
  adminDesa,
  filters,
  bulanOptions,
  kegiatanOptions,
  onFiltersChange,
  onClose,
  onExport,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // ─── Derived Data ─────────────────────────────────────────────────────────

  const kelompokOptions = useMemo(() => {
    if (adminDesa) {
      return [
        ...(KELOMPOK_BY_DESA[adminDesa as keyof typeof KELOMPOK_BY_DESA] ?? []),
      ];
    }

    if (filters.desa.length > 0) {
      return Array.from(
        new Set(
          filters.desa.flatMap((desa) => [
            ...(KELOMPOK_BY_DESA[desa as keyof typeof KELOMPOK_BY_DESA] ?? []),
          ]),
        ),
      );
    }

    return Array.from(new Set(Object.values(KELOMPOK_BY_DESA).flat()));
  }, [adminDesa, filters.desa]);

  const filteredKegiatan = useMemo(
    () =>
      [...kegiatanOptions]
        .filter(
          (kegiatan) =>
            !filters.bulan ||
            kegiatan.tanggal_mulai.slice(0, 7) === filters.bulan,
        )
        .sort(
          (a, b) =>
            new Date(`${b.tanggal_mulai}T00:00:00+07:00`).getTime() -
            new Date(`${a.tanggal_mulai}T00:00:00+07:00`).getTime(),
        ),
    [filters.bulan, kegiatanOptions],
  );

  const activeFilterCount =
    Number(Boolean(filters.bulan)) +
    Number(Boolean(filters.kegiatanId)) +
    filters.desa.length +
    filters.kelompok.length +
    filters.kelas.length;

  const desaCheckboxOptions = useMemo(
    () => toCheckboxOptions(DESA_OPTIONS),
    [],
  );

  const kelompokCheckboxOptions = useMemo(
    () => toCheckboxOptions(kelompokOptions),
    [kelompokOptions],
  );

  const kelasCheckboxOptions = useMemo(
    () => toCheckboxOptions(KELAS_OPTIONS),
    [],
  );

  // ─── Handlers ─────────────────────────────────────────────────────────────

  function updateFilters(partial: Partial<ExportFilters>) {
    onFiltersChange({
      ...filters,
      ...partial,
    });

    setError("");
  }

  function handleReset() {
    onFiltersChange({
      ...EMPTY_FILTERS,
      desa: adminDesa ? [adminDesa] : [],
    });

    setError("");
  }

  function handleDesaChange(desa: string[]) {
    const nextKelompokOptions = new Set<string>(
      desa.flatMap((item) => [
        ...(KELOMPOK_BY_DESA[item as keyof typeof KELOMPOK_BY_DESA] ?? []),
      ]),
    );

    updateFilters({
      desa,
      kelompok: filters.kelompok.filter((kelompok) =>
        nextKelompokOptions.has(kelompok),
      ),
    });
  }

  async function handleExport() {
    if (loading) return;

    setLoading(true);
    setError("");

    try {
      await onExport({
        ...filters,
        desa: adminDesa ? [adminDesa] : filters.desa,
        search: "",
      });
    } catch (err) {
      console.error("Gagal mengekspor rekapitulasi:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengekspor rekapitulasi.",
      );
    } finally {
      setLoading(false);
    }
  }

  function handleClose() {
    if (loading) return;
    onClose();
  }

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <ModalWrapper
      onClose={handleClose}
      ariaLabel="Ekspor Rekapitulasi"
      size="lg"
    >
      <div className="flex max-h-[90dvh] w-full flex-col overflow-hidden">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border-green px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-light-green text-primary-green">
              <DownloadIcon className="h-4 w-4" />
            </div>

            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-primary-text">
                Ekspor Rekapitulasi
              </h2>

              <p className="mt-0.5 text-ui-sm text-secondary-text">
                Pilih data untuk diunduh dalam format Excel.
              </p>
            </div>
          </div>

          <IconButton
            type="button"
            label="Tutup modal"
            variant="neutral"
            size="md"
            onClick={handleClose}
            disabled={loading}
          >
            <CloseIcon className="h-4 w-4" />
          </IconButton>
        </div>

        {/* Content */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
          {/* Informasi */}
          <div className="flex items-start gap-2 rounded-xl border border-status-info/20 bg-status-info-bg px-3 py-2.5">
            <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-status-info" />

            <p className="text-ui-sm leading-4 text-primary-text">
              Semua peserta yang sesuai filter akan diekspor, termasuk data di
              halaman tabel lainnya.
            </p>
          </div>

          {/* Periode dan kegiatan */}
          <section>
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h3 className="text-ui-base font-semibold text-primary-text">
                Periode dan kegiatan
              </h3>

              <span className="text-ui-xs text-secondary-text">Opsional</span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="min-w-0">
                <label htmlFor="export-bulan" className={LABEL_CLASS}>
                  Periode
                </label>

                <select
                  id="export-bulan"
                  value={filters.bulan}
                  onChange={(event) =>
                    updateFilters({
                      bulan: event.target.value,
                      kegiatanId: "",
                    })
                  }
                  disabled={loading}
                  className={INPUT_CLASS}
                >
                  <option value="">Semua periode</option>

                  {bulanOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="min-w-0">
                <label htmlFor="export-kegiatan" className={LABEL_CLASS}>
                  Kegiatan
                </label>

                <select
                  id="export-kegiatan"
                  value={filters.kegiatanId}
                  onChange={(event) =>
                    updateFilters({
                      kegiatanId: event.target.value,
                    })
                  }
                  disabled={loading}
                  className={INPUT_CLASS}
                >
                  <option value="">Semua kegiatan</option>

                  {filteredKegiatan.map((kegiatan) => (
                    <option key={kegiatan.id} value={String(kegiatan.id)}>
                      {kegiatan.nama} ({formatBulan(kegiatan.tanggal_mulai)})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Cakupan peserta */}
          <section className="border-t border-border-green pt-3">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-ui-base font-semibold text-primary-text">
                Cakupan peserta
              </h3>

              <span className="text-ui-sm text-secondary-text">
                {activeFilterCount > 0
                  ? `${activeFilterCount} pilihan aktif`
                  : "Semua peserta"}
              </span>
            </div>

            <div className="space-y-4">
              {/* Desa */}
              {adminDesa === null ? (
                <CheckboxGroup
                  label="Desa"
                  options={desaCheckboxOptions}
                  values={filters.desa}
                  onChange={handleDesaChange}
                  className="space-y-1"
                />
              ) : (
                <div>
                  <p className={LABEL_CLASS}>Desa</p>

                  <div className="mt-1.5 flex min-h-9 items-center rounded-xl border border-border-green bg-main-bg px-3 py-2 text-ui-base text-primary-text">
                    <span className="truncate">{adminDesa}</span>
                  </div>
                </div>
              )}

              {/* Kelompok */}
              <CheckboxGroup
                label="Kelompok"
                options={kelompokCheckboxOptions}
                values={filters.kelompok}
                onChange={(kelompok) => updateFilters({ kelompok })}
                className="space-y-1"
              />

              {/* Kelas */}
              <CheckboxGroup
                label="Kelas"
                options={kelasCheckboxOptions}
                values={filters.kelas}
                onChange={(kelas) => updateFilters({ kelas })}
                className="space-y-1"
              />
            </div>
          </section>

          {/* Error */}
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-status-danger/20 bg-status-danger-bg px-3 py-2.5 text-ui-base leading-4 text-status-danger"
            >
              <span className="min-w-0">{error}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-border-green bg-main-bg/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <Button
            type="button"
            variant="ghost"
            size="md"
            onClick={handleReset}
            disabled={loading}
          >
            Reset filter
          </Button>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={handleClose}
              disabled={loading}
            >
              Batal
            </Button>

            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={handleExport}
              disabled={loading}
              isLoading={loading}
              leftIcon={
                !loading ? <DownloadIcon className="h-4 w-4" /> : undefined
              }
            >
              {loading ? "Memproses..." : "Unduh Excel"}
            </Button>
          </div>
        </div>
      </div>
    </ModalWrapper>
  );
}
