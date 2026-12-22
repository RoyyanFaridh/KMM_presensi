"use client";

import { useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import type { AsalPeserta, Mudamudi } from "../../backend/mudamudi/types";

import {
  ASAL_PESERTA_OPTIONS,
  DESA_OPTIONS,
  JENIS_KELAMIN_OPTIONS,
  JENJANG_OPTIONS,
  KELOMPOK_BY_DESA,
  KELOMPOK_OPTIONS,
  KELAS_OPTIONS,
  PONDOK_KELAS_OPTIONS,
} from "../../backend/mudamudi/constants";

import { exportUmumExcel } from "../../backend/mudamudi/export/excel/umum";
import { exportPondokExcel } from "../../backend/mudamudi/export/excel/pondok";

import { exportUmumQR } from "../../backend/mudamudi/export/qr/umum";
import { exportPondokQR } from "../../backend/mudamudi/export/qr/pondok";

import {
  ModalWrapper,
  Button,
  IconButton,
  DownloadIcon,
  CloseIcon,
} from "../common";

type ExportMode = "excel" | "qr";

type Props = {
  allData: Mudamudi[];
  adminDesa: string | null;
  initialMode: ExportMode;
  onClose: () => void;
};

type MultiSelectChipsProps = {
  options: readonly string[];
  selected: string[];
  onToggle: (value: string) => void;
};

function MultiSelectChips({
  options,
  selected,
  onToggle,
}: MultiSelectChipsProps) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((option) => {
        const isSelected = selected.includes(option);

        return (
          <Button
            key={option}
            type="button"
            size="sm"
            variant={isSelected ? "primary" : "outline"}
            onClick={() => onToggle(option)}
            aria-pressed={isSelected}
            className="h-8! min-h-8! rounded-lg! px-2.5! text-ui-lg! font-medium!"
          >
            {option}
          </Button>
        );
      })}
    </div>
  );
}

function ExportSection({
  title,
  children,
  className = "",
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={[
        "min-w-0 border-t border-border-green pt-3 first:border-t-0 first:pt-0",
        className,
      ].join(" ")}
    >
      <p className="mb-2 text-ui-lg font-semibold text-primary-text">{title}</p>

      {children}
    </section>
  );
}

export default function ExportModal({
  allData,
  adminDesa,
  initialMode,
  onClose,
}: Props) {
  const exportMode = initialMode;
  const isSuperAdmin = adminDesa === null;

  const [selectedAsalPeserta, setSelectedAsalPeserta] = useState<AsalPeserta[]>(
    [],
  );

  const [selectedDesa, setSelectedDesa] = useState<string[]>([]);
  const [selectedJenisKelamin, setSelectedJenisKelamin] = useState<string[]>(
    [],
  );
  const [selectedKelompok, setSelectedKelompok] = useState<string[]>([]);
  const [selectedJenjang, setSelectedJenjang] = useState<string[]>([]);
  const [selectedKelas, setSelectedKelas] = useState<string[]>([]);

  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const includesUmum =
    selectedAsalPeserta.length === 0 || selectedAsalPeserta.includes("Umum");

  const includesPondok =
    selectedAsalPeserta.length === 0 || selectedAsalPeserta.includes("Pondok");

  const showUmumFilters = includesUmum;

  // Batasi data berdasarkan hak akses admin.
  // Admin desa hanya dapat mengakses peserta Umum di desanya.
  const scopedData = useMemo(() => {
    const activeData = allData.filter((item) => !item.deleted_at);

    if (isSuperAdmin) {
      return activeData;
    }

    return activeData.filter(
      (item) => item.asal_peserta === "Umum" && item.desa === adminDesa,
    );
  }, [allData, adminDesa, isSuperAdmin]);

  // Opsi kelompok mengikuti desa yang dipilih.
  const kelompokOptions = useMemo(() => {
    if (!isSuperAdmin) {
      const key = adminDesa as keyof typeof KELOMPOK_BY_DESA;

      return [...(KELOMPOK_BY_DESA[key] ?? [])];
    }

    if (selectedDesa.length > 0) {
      return Array.from(
        new Set(
          selectedDesa.flatMap((desa) => {
            const key = desa as keyof typeof KELOMPOK_BY_DESA;

            return [...(KELOMPOK_BY_DESA[key] ?? [])];
          }),
        ),
      );
    }

    return [...KELOMPOK_OPTIONS];
  }, [isSuperAdmin, adminDesa, selectedDesa]);

  // Opsi kelas mengikuti asal peserta yang dipilih.
  const kelasOptions = useMemo(() => {
    if (includesUmum && includesPondok) {
      return Array.from(new Set([...KELAS_OPTIONS, ...PONDOK_KELAS_OPTIONS]));
    }

    if (includesPondok) {
      return [...PONDOK_KELAS_OPTIONS];
    }

    return [...KELAS_OPTIONS];
  }, [includesUmum, includesPondok]);

  // Terapkan seluruh filter ekspor.
  const filteredData = useMemo(() => {
    return scopedData.filter((item) => {
      const matchAsalPeserta =
        selectedAsalPeserta.length === 0 ||
        selectedAsalPeserta.includes(item.asal_peserta);

      const matchDesa =
        item.asal_peserta === "Pondok" ||
        selectedDesa.length === 0 ||
        (item.desa !== null && selectedDesa.includes(item.desa));

      const matchKelompok =
        item.asal_peserta === "Pondok" ||
        selectedKelompok.length === 0 ||
        (item.kelompok !== null && selectedKelompok.includes(item.kelompok));

      const matchJenjang =
        item.asal_peserta === "Pondok" ||
        selectedJenjang.length === 0 ||
        (item.jenjang !== null && selectedJenjang.includes(item.jenjang));

      const matchJenisKelamin =
        selectedJenisKelamin.length === 0 ||
        (item.jenis_kelamin !== null &&
          selectedJenisKelamin.includes(item.jenis_kelamin));

      const matchKelas =
        selectedKelas.length === 0 || selectedKelas.includes(item.kelas);

      return (
        matchAsalPeserta &&
        matchDesa &&
        matchKelompok &&
        matchJenjang &&
        matchJenisKelamin &&
        matchKelas
      );
    });
  }, [
    scopedData,
    selectedAsalPeserta,
    selectedDesa,
    selectedKelompok,
    selectedJenjang,
    selectedJenisKelamin,
    selectedKelas,
  ]);

  const activeFilterCount =
    selectedAsalPeserta.length +
    selectedDesa.length +
    selectedKelompok.length +
    selectedJenisKelamin.length +
    selectedJenjang.length +
    selectedKelas.length;

  // Pisahkan hasil filter untuk export Umum dan Pondok.
  const umumData = useMemo(
    () => filteredData.filter((item) => item.asal_peserta === "Umum"),
    [filteredData],
  );

  const pondokData = useMemo(
    () => filteredData.filter((item) => item.asal_peserta === "Pondok"),
    [filteredData],
  );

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

    setExportError(null);
  }

  function handleAsalPesertaChange(value: string) {
    const asalPeserta = value as AsalPeserta;

    const nextAsalPeserta = selectedAsalPeserta.includes(asalPeserta)
      ? selectedAsalPeserta.filter((item) => item !== asalPeserta)
      : [...selectedAsalPeserta, asalPeserta];

    const nextIncludesUmum =
      nextAsalPeserta.length === 0 || nextAsalPeserta.includes("Umum");

    const nextIncludesPondok =
      nextAsalPeserta.length === 0 || nextAsalPeserta.includes("Pondok");

    setSelectedAsalPeserta(nextAsalPeserta);

    if (!nextIncludesUmum) {
      setSelectedDesa([]);
      setSelectedKelompok([]);
      setSelectedJenjang([]);
    }

    const allowedKelas: string[] =
      nextIncludesUmum && nextIncludesPondok
        ? [...KELAS_OPTIONS, ...PONDOK_KELAS_OPTIONS]
        : nextIncludesPondok
          ? [...PONDOK_KELAS_OPTIONS]
          : [...KELAS_OPTIONS];

    setSelectedKelas((current) =>
      current.filter((kelas) => allowedKelas.includes(kelas)),
    );

    setExportError(null);
  }

  function handleDesaChange(desa: string) {
    const nextDesa = selectedDesa.includes(desa)
      ? selectedDesa.filter((item) => item !== desa)
      : [...selectedDesa, desa];

    setSelectedDesa(nextDesa);

    const allowedKelompok: string[] =
      nextDesa.length > 0
        ? nextDesa.flatMap((item) => {
            const key = item as keyof typeof KELOMPOK_BY_DESA;

            return [...(KELOMPOK_BY_DESA[key] ?? [])];
          })
        : [...KELOMPOK_OPTIONS];

    setSelectedKelompok((current) =>
      current.filter((kelompok) => allowedKelompok.includes(kelompok)),
    );

    setExportError(null);
  }

  function handleReset() {
    setSelectedAsalPeserta([]);
    setSelectedDesa([]);
    setSelectedKelompok([]);
    setSelectedJenisKelamin([]);
    setSelectedJenjang([]);
    setSelectedKelas([]);
    setExportError(null);
  }

  async function handleExport(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (isExporting) return;

    setIsExporting(true);
    setExportError(null);

    try {
      if (filteredData.length === 0) {
        setExportError(
          "Tidak ada data yang sesuai dengan filter pilihan. Silakan ubah filter dan coba kembali.",
        );
        return;
      }

      if (exportMode === "excel") {
        // Export Excel Umum dan Pondok secara berurutan.
        if (umumData.length > 0) {
          await exportUmumExcel({
            data: umumData,
            adminDesa,
          });
        }

        if (pondokData.length > 0) {
          await exportPondokExcel({
            data: pondokData,
            adminDesa,
          });
        }
      } else {
        // Export QR Umum dan Pondok secara berurutan.
        // Masing-masing generator menghasilkan file ZIP tersendiri.
        if (umumData.length > 0) {
          await exportUmumQR({
            data: umumData,
            adminDesa,
          });
        }

        if (pondokData.length > 0) {
          await exportPondokQR({
            data: pondokData,
            adminDesa,
          });
        }
      }

      onClose();
    } catch (error) {
      console.error("Gagal mengekspor data Generus:", error);

      setExportError(
        error instanceof Error
          ? error.message
          : exportMode === "excel"
            ? "Export Excel gagal. Silakan coba kembali."
            : "Export QR gagal. Silakan coba kembali.",
      );
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <ModalWrapper
      onClose={onClose}
      ariaLabel="Ekspor data Generus dan Pondok"
      size="xl"
    >
      <form
        onSubmit={handleExport}
        aria-busy={isExporting}
        className="flex max-h-[64dvh] min-h-0 w-full flex-col overflow-hidden bg-card-bg"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border-green px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-light-green text-primary-green">
              <DownloadIcon className="h-4 w-4" />
            </div>

            <div className="min-w-0">
              <h2 className="text-ui-lg font-semibold leading-5 text-primary-text">
                {exportMode === "excel"
                  ? "Ekspor Data Generus"
                  : "Ekspor QR Generus"}
              </h2>

              <p className="mt-0.5 text-ui-base leading-4 text-secondary-text">
                {exportMode === "excel"
                  ? "Pilih kriteria data yang ingin diekspor ke Excel."
                  : "Pilih kriteria data yang ingin dibuat menjadi kartu QR."}
              </p>
            </div>
          </div>

          <IconButton
            type="button"
            label="Tutup"
            onClick={onClose}
            disabled={isExporting}
            variant="neutral"
            size="md"
          >
            <CloseIcon className="h-4 w-4" />
          </IconButton>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
          <div className="grid grid-cols-1 gap-x-6 gap-y-4 lg:grid-cols-2 lg:gap-x-8">
            <div className="min-w-0 space-y-4">
              {isSuperAdmin && (
                <ExportSection title="Asal Peserta">
                  <MultiSelectChips
                    options={ASAL_PESERTA_OPTIONS}
                    selected={selectedAsalPeserta}
                    onToggle={handleAsalPesertaChange}
                  />

                  <p className="mt-2 text-ui-sm text-secondary-text">
                    {selectedAsalPeserta.length === 0
                      ? "Tidak ada pilihan berarti seluruh asal peserta."
                      : `${selectedAsalPeserta.length} asal peserta dipilih.`}
                  </p>
                </ExportSection>
              )}

              {showUmumFilters && (
                <ExportSection title="Desa">
                  {isSuperAdmin ? (
                    <MultiSelectChips
                      options={DESA_OPTIONS}
                      selected={selectedDesa}
                      onToggle={handleDesaChange}
                    />
                  ) : (
                    <div className="inline-flex items-center rounded-lg border border-[#D5EBDD] bg-light-green px-3 py-1.5">
                      <span className="text-ui-lg font-medium text-primary-green">
                        {adminDesa}
                      </span>
                    </div>
                  )}

                  {isSuperAdmin && (
                    <p className="mt-2 text-ui-sm text-secondary-text">
                      {selectedDesa.length === 0
                        ? "Tidak ada pilihan berarti seluruh desa."
                        : `${selectedDesa.length} desa dipilih.`}
                    </p>
                  )}
                </ExportSection>
              )}

              {showUmumFilters && (
                <ExportSection title="Kelompok">
                  <MultiSelectChips
                    options={kelompokOptions}
                    selected={selectedKelompok}
                    onToggle={(value) =>
                      toggleArrayValue(
                        value,
                        selectedKelompok,
                        setSelectedKelompok,
                      )
                    }
                  />

                  <p className="mt-2 text-ui-sm text-secondary-text">
                    {selectedKelompok.length === 0
                      ? "Tidak ada pilihan berarti seluruh kelompok."
                      : `${selectedKelompok.length} kelompok dipilih.`}
                  </p>
                </ExportSection>
              )}
            </div>

            <div className="min-w-0 space-y-4 border-t border-border-green pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
              <ExportSection title="Jenis Kelamin">
                <MultiSelectChips
                  options={JENIS_KELAMIN_OPTIONS}
                  selected={selectedJenisKelamin}
                  onToggle={(value) =>
                    toggleArrayValue(
                      value,
                      selectedJenisKelamin,
                      setSelectedJenisKelamin,
                    )
                  }
                />
              </ExportSection>

              {showUmumFilters && (
                <ExportSection title="Jenjang">
                  <MultiSelectChips
                    options={JENJANG_OPTIONS}
                    selected={selectedJenjang}
                    onToggle={(value) =>
                      toggleArrayValue(
                        value,
                        selectedJenjang,
                        setSelectedJenjang,
                      )
                    }
                  />
                </ExportSection>
              )}

              <ExportSection title="Kelas">
                <MultiSelectChips
                  options={kelasOptions}
                  selected={selectedKelas}
                  onToggle={(value) =>
                    toggleArrayValue(value, selectedKelas, setSelectedKelas)
                  }
                />
              </ExportSection>
            </div>
          </div>
        </div>

        <div className="shrink-0 border-t border-border-green px-4 py-3 sm:px-6">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#DCE9DF] bg-[#F5F9F6] px-3.5 py-2.5">
            <div className="min-w-0">
              <p className="text-ui-base font-semibold text-[#34483A]">
                {exportMode === "excel"
                  ? "Data yang akan diekspor"
                  : "Kartu QR yang akan dibuat"}
              </p>

              <p className="mt-0.5 text-ui-sm text-secondary-text">
                {activeFilterCount > 0
                  ? `${activeFilterCount} pilihan filter aktif`
                  : "Seluruh data sesuai hak akses akun"}
              </p>
            </div>

            <div className="flex shrink-0 items-baseline gap-1.5">
              <span className="text-ui-lg font-bold tabular-nums text-primary-green">
                {filteredData.length}
              </span>

              <span className="text-ui-base text-secondary-text">
                {exportMode === "excel" ? "Peserta" : "QR"}
              </span>
            </div>
          </div>

          {exportMode === "excel" && filteredData.length > 0 && (
            <p className="mt-2 text-ui-sm leading-4 text-secondary-text">
              {umumData.length > 0 && pondokData.length > 0
                ? `Akan dibuat 2 file Excel: ${umumData.length} peserta Umum dan ${pondokData.length} peserta Pondok.`
                : umumData.length > 0
                  ? `Akan dibuat 1 file Excel berisi ${umumData.length} peserta Umum.`
                  : `Akan dibuat 1 file Excel berisi ${pondokData.length} peserta Pondok.`}
            </p>
          )}

          {exportMode === "qr" && filteredData.length > 0 && (
            <p className="mt-2 text-ui-sm leading-4 text-secondary-text">
              {umumData.length > 0 && pondokData.length > 0
                ? `Akan dibuat 2 file ZIP: ${umumData.length} QR Umum (Desa/Kelompok) dan ${pondokData.length} QR Pondok (Kelas).`
                : umumData.length > 0
                  ? `Akan dibuat 1 file ZIP berisi ${umumData.length} QR Umum berdasarkan Desa/Kelompok.`
                  : `Akan dibuat 1 file ZIP berisi ${pondokData.length} QR Pondok berdasarkan Kelas.`}
            </p>
          )}

          {exportError && (
            <div
              role="alert"
              className="mt-2 rounded-xl border border-status-danger/20 bg-status-danger-bg px-3 py-2 text-ui-base leading-4 text-status-danger"
            >
              {exportError}
            </div>
          )}
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-border-green bg-main-bg px-4 py-3 sm:px-6">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleReset}
            disabled={isExporting || activeFilterCount === 0}
            className="px-2! text-secondary-text underline underline-offset-2"
          >
            Reset filter
          </Button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onClose}
              disabled={isExporting}
            >
              Batal
            </Button>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isExporting || filteredData.length === 0}
              isLoading={isExporting}
              leftIcon={
                !isExporting ? (
                  <DownloadIcon className="h-3.5 w-3.5" />
                ) : undefined
              }
            >
              {isExporting
                ? exportMode === "excel"
                  ? "Menyiapkan Excel..."
                  : "Membuat QR..."
                : exportMode === "excel"
                  ? "Unduh Excel"
                  : "Unduh QR ZIP"}
            </Button>
          </div>
        </footer>
      </form>
    </ModalWrapper>
  );
}
