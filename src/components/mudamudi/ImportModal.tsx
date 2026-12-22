"use client";

import { useRef, useState } from "react";
import type { ChangeEvent } from "react";

import {
  importMudamudi,
  previewImportMudamudi,
} from "../../backend/mudamudi/importActions";
import type { ImportRow } from "../../backend/mudamudi/import/shared";

import {
  ModalWrapper,
  Button,
  IconButton,
  Badge,
  DataTable,
  type DataTableColumn,
  UploadIcon,
  CloseIcon,
  AlertCircleIcon,
  AlertTriangleIcon,
  InfoIcon,
  CheckIcon,
} from "../common";

export type ImportMode = "umum" | "pondok";

type ImportAction = "insert" | "update";

type PreviewRow = ImportRow & {
  importAction?: ImportAction;
};

type ImportError = {
  rowNumber: number;
  message: string;
};

type ImportWarning = {
  rowNumber: number;
  message: string;
};

type Props = {
  initialMode: ImportMode;
  adminDesa: string | null;
  onClose: () => void;
  onSuccess: () => void;
};

const ACCEPTED_FILE_EXTENSIONS = [".xlsx", ".csv"];

function isSupportedFile(fileName: string): boolean {
  const normalizedName = fileName.toLowerCase();

  return ACCEPTED_FILE_EXTENSIONS.some((extension) =>
    normalizedName.endsWith(extension),
  );
}

function getFileFormat(fileName: string): string {
  return fileName.toLowerCase().endsWith(".csv") ? ".csv" : ".xlsx";
}

export default function ImportModal({
  initialMode,
  adminDesa,
  onClose,
  onSuccess,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  const isPondok = initialMode === "pondok";
  const isSuperAdmin = adminDesa === null;
  const isModeAllowed = !isPondok || isSuperAdmin;

  const modeLabel = isPondok ? "Pondok" : "Generus";
  const expectedAsalPeserta = isPondok ? "Pondok" : "Umum";

  const [file, setFile] = useState<File | null>(null);
  const [previewData, setPreviewData] = useState<PreviewRow[]>([]);
  const [errors, setErrors] = useState<ImportError[]>([]);
  const [warnings, setWarnings] = useState<ImportWarning[]>([]);
  const [newCount, setNewCount] = useState(0);
  const [updateCount, setUpdateCount] = useState(0);
  const [reviewCount, setReviewCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState<"upload" | "preview">("upload");
  const [previewReady, setPreviewReady] = useState(false);
  const [showMobileHelp, setShowMobileHelp] = useState(false);

  function createImportFormData(): FormData {
    const formData = new FormData();

    if (file) {
      formData.append("file", file, file.name);
    }

    // Parameter ini akan digunakan backend untuk membedakan
    // impor Generus Umum dan Pondok.
    formData.append("asal_peserta", expectedAsalPeserta);

    return formData;
  }

  function clearPreview() {
    setPreviewData([]);
    setErrors([]);
    setWarnings([]);
    setNewCount(0);
    setUpdateCount(0);
    setReviewCount(0);
    setPreviewReady(false);
  }

  function resetFile() {
    if (loading) return;

    setFile(null);
    clearPreview();
    setStep("upload");
    setError("");
    setShowMobileHelp(false);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    if (loading) return;

    const selectedFile = e.target.files?.[0] ?? null;

    setError("");
    clearPreview();
    setStep("upload");

    if (!selectedFile) {
      setFile(null);
      return;
    }

    if (!isSupportedFile(selectedFile.name)) {
      setFile(null);
      setError("File harus berformat .xlsx atau .csv.");
      e.target.value = "";
      return;
    }

    setFile(selectedFile);
  }

  async function handlePreview() {
    if (loading) return;

    if (!isModeAllowed) {
      setError("Hanya admin daerah yang dapat mengimpor data Pondok.");
      return;
    }

    if (!file) {
      setError("Pilih file Excel atau CSV terlebih dahulu.");
      return;
    }

    setLoading(true);
    setError("");
    clearPreview();

    try {
      const result = await previewImportMudamudi(createImportFormData());

      if (!result.success) {
        setError(result.error || "Gagal memeriksa file.");
        setStep("upload");
        return;
      }

      const allData = (result.data ?? []) as PreviewRow[];

      // Tampilkan hanya data yang sesuai dengan mode impor.
      const data = allData.filter(
        (item) => (item.asal_peserta || "Umum") === expectedAsalPeserta,
      );

      setPreviewData(data);
      setErrors(result.errors ?? []);
      setWarnings(result.warnings ?? []);
      setNewCount(result.newCount ?? 0);
      setUpdateCount(result.updateCount ?? 0);
      setReviewCount(result.reviewCount ?? result.errors?.length ?? 0);
      setStep("preview");
      setPreviewReady(true);

      if (data.length === 0) {
        setError(
          result.errors?.length
            ? "Tidak ada data yang sesuai dan lolos validasi. Periksa rincian kesalahan."
            : `Tidak ditemukan data ${modeLabel} yang dapat diproses.`,
        );
      }
    } catch (err) {
      console.error(`Gagal memeriksa file ${modeLabel}:`, err);

      setError(
        err instanceof Error
          ? `Gagal membaca file: ${err.message}`
          : "Gagal membaca file. Silakan coba lagi.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleImport() {
    if (loading) return;

    if (!isModeAllowed) {
      setError("Hanya admin daerah yang dapat mengimpor data Pondok.");
      return;
    }

    if (!file) {
      setError("Pilih file Excel atau CSV terlebih dahulu.");
      return;
    }

    if (!previewReady || previewData.length === 0) {
      setError("Periksa file terlebih dahulu dan pastikan ada data valid.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const result = await importMudamudi(createImportFormData());

      if (result.error) {
        const importedCount = result.imported ?? 0;
        const updatedCount = result.updated ?? 0;
        const skippedCount = result.skipped ?? 0;

        if (importedCount > 0 || updatedCount > 0) {
          setError(
            `${result.error} Sebagian perubahan mungkin sudah tersimpan: ${importedCount} data baru, ${updatedCount} data diperbarui, dan ${skippedCount} data dilewati. Periksa data sebelum mengulangi impor.`,
          );

          onSuccess();
        } else {
          setError(result.error);
        }

        return;
      }

      if (!result.success) {
        setError("Server tidak mengonfirmasi keberhasilan impor.");
        return;
      }

      onSuccess();
      onClose();
    } catch (err) {
      console.error(`Gagal mengimpor data ${modeLabel}:`, err);

      setError(
        err instanceof Error
          ? `Terjadi kesalahan saat impor: ${err.message}`
          : "Terjadi kesalahan saat mengimpor data. Silakan coba lagi.",
      );
    } finally {
      setLoading(false);
    }
  }

  const canImport =
    isModeAllowed && previewReady && previewData.length > 0 && !loading;

  const totalReady = newCount + updateCount;

  const previewColumns: DataTableColumn<PreviewRow>[] = [
    {
      key: "number",
      header: "#",
      className: "w-10 text-secondary-text",
      headerClassName: "w-10",
      cell: (_item, index) => index + 1,
    },
    {
      key: "nama",
      header: "Nama",
      className: "min-w-40 font-semibold text-primary-text",
      cell: (item) => item.nama,
    },
    ...(isPondok
      ? []
      : [
          {
            key: "desa",
            header: "Desa",
            className: "whitespace-nowrap",
            cell: (item: PreviewRow) =>
              item.desa || <span className="text-secondary-text">—</span>,
          },
          {
            key: "kelompok",
            header: "Kelompok",
            className: "whitespace-nowrap",
            cell: (item: PreviewRow) =>
              item.kelompok || <span className="text-secondary-text">—</span>,
          },
        ]),
    {
      key: "gender",
      header: "Jenis Kelamin",
      className: "whitespace-nowrap",
      cell: (item) => item.jenis_kelamin,
    },
    {
      key: "tahun",
      header: "Tahun Lahir",
      className: "whitespace-nowrap",
      cell: (item) =>
        item.tahun_lahir ?? <span className="text-secondary-text">Kosong</span>,
    },
    ...(isPondok
      ? []
      : [
          {
            key: "jenjang",
            header: "Jenjang",
            className: "whitespace-nowrap",
            cell: (item: PreviewRow) =>
              item.jenjang || <span className="text-secondary-text">—</span>,
          },
        ]),
    {
      key: "kelas",
      header: "Kelas",
      className: "whitespace-nowrap",
      cell: (item) =>
        item.kelas || <span className="text-status-warning">Kosong</span>,
    },
    {
      key: "status",
      header: "Status",
      className: "whitespace-nowrap",
      cell: (item) =>
        item.importAction === "update" ? (
          <Badge variant="info" size="sm">
            Perbarui Data
          </Badge>
        ) : (
          <Badge variant="success" size="sm">
            Data Baru
          </Badge>
        ),
    },
  ];

  const helpContent = isPondok ? (
    <>
      <p>
        <span className="font-semibold text-primary-green">Data Pondok:</span>{" "}
        Nama, Asal Peserta, Jenis Kelamin, dan Kelas Pondok. Desa, Kelompok,
        serta Jenjang dikosongkan.
      </p>
      <p>
        Kelas Pondok menggunakan pilihan <strong>Pelajar</strong> atau{" "}
        <strong>Usia Nikah</strong>.
      </p>
    </>
  ) : (
    <>
      <p>
        <span className="font-semibold text-primary-green">Data Generus:</span>{" "}
        Nama, Desa, Kelompok, Jenis Kelamin, dan Jenjang. Kelas dihitung
        otomatis dari Jenjang.
      </p>
    </>
  );

  if (!isModeAllowed) {
    return (
      <ModalWrapper
        size="sm"
        onClose={onClose}
        ariaLabel="Akses impor Pondok tidak tersedia"
      >
        <div className="space-y-4 bg-card-bg p-5">
          <div className="flex items-center gap-2">
            <AlertCircleIcon className="h-5 w-5 text-status-danger" />
            <h2 className="text-ui-lg font-semibold text-primary-text">
              Akses tidak tersedia
            </h2>
          </div>
          <p className="text-ui-base text-secondary-text">
            Fitur Import Pondok hanya dapat digunakan oleh admin daerah.
          </p>
          <div className="flex justify-end">
            <Button type="button" onClick={onClose}>
              Tutup
            </Button>
          </div>
        </div>
      </ModalWrapper>
    );
  }

  return (
    <ModalWrapper
      size="xl"
      onClose={loading ? () => {} : onClose}
      ariaLabel={`Import data ${modeLabel}`}
    >
      <div className="flex max-h-[85dvh] min-h-0 w-full flex-col overflow-hidden bg-card-bg">
        {/* Header */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border-green px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-light-green text-primary-green">
              <UploadIcon className="h-4 w-4" />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-ui-lg font-semibold tracking-tight text-primary-text">
                  Import Data {modeLabel}
                </h2>
                <Badge variant={isPondok ? "info" : "success"} size="sm">
                  {modeLabel}
                </Badge>
              </div>

              <p className="mt-0.5 text-ui-base leading-4 text-secondary-text">
                Tambahkan data baru atau perbarui data {modeLabel} yang sudah
                terdaftar.
              </p>
            </div>
          </div>

          <IconButton
            type="button"
            label="Tutup"
            onClick={onClose}
            disabled={loading}
            variant="neutral"
            size="md"
          >
            <CloseIcon className="h-4 w-4" />
          </IconButton>
        </header>

        {/* Content */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3 sm:px-6 sm:py-5">
          {error && (
            <div
              role="alert"
              className="mb-3 flex items-start gap-2 rounded-xl border border-status-danger/20 bg-status-danger-bg px-3 py-2.5 sm:mb-4 sm:px-3.5 sm:py-3"
            >
              <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-status-danger" />
              <p className="text-ui-base leading-4 text-status-danger">
                {error}
              </p>
            </div>
          )}

          {/* Upload */}
          {step === "upload" && (
            <div className="space-y-3 sm:space-y-4">
              {/* Mobile upload */}
              <div className="space-y-2 md:hidden">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => inputRef.current?.click()}
                  className="flex min-h-19 w-full items-center gap-3 rounded-xl border border-dashed border-[#C9D8CE] bg-[#F8FAF8] px-3 py-3 text-left transition hover:border-accent-green hover:bg-light-green/40 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border-green bg-white text-primary-green">
                    {file ? (
                      <CheckIcon className="h-5 w-5" />
                    ) : (
                      <UploadIcon className="h-5 w-5" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-ui-lg font-semibold text-primary-text">
                      {file ? file.name : "Pilih File"}
                    </p>
                    <p className="mt-1 text-ui-sm text-secondary-text">
                      {file
                        ? "Ketuk untuk mengganti file"
                        : `Pilih file data ${modeLabel} (.xlsx / .csv)`}
                    </p>
                  </div>

                  <span className="shrink-0 rounded-lg border border-border-green bg-white px-2 py-1 text-ui-sm font-medium text-primary-green">
                    {file ? getFileFormat(file.name) : ".xlsx / .csv"}
                  </span>
                </button>

                <div className="flex items-center justify-between gap-2">
                  <p className="min-w-0 text-ui-sm leading-4 text-secondary-text">
                    Disarankan menggunakan file hasil Export Data.
                  </p>

                  <IconButton
                    type="button"
                    label={showMobileHelp ? "Tutup panduan" : "Buka panduan"}
                    aria-expanded={showMobileHelp}
                    onClick={() => setShowMobileHelp((prev) => !prev)}
                    variant={showMobileHelp ? "primary" : "neutral"}
                    size="sm"
                    bordered
                  >
                    <InfoIcon className="h-4 w-4" />
                  </IconButton>
                </div>

                {showMobileHelp && (
                  <div className="space-y-2 rounded-xl border border-border-green bg-[#F8FAF8] p-3">
                    <div>
                      <p className="text-ui-base font-semibold text-primary-text">
                        Ketentuan Format Kolom
                      </p>

                      <div className="mt-1.5 space-y-1 text-ui-sm leading-4 text-secondary-text">
                        {helpContent}
                        <p>
                          Tempat, Tahun Lahir, No HP, Pekerjaan, dan Alamat
                          merupakan data opsional.
                        </p>
                        <p>Kolom NO hanya digunakan sebagai nomor urut.</p>
                      </div>
                    </div>

                    <div className="border-t border-border-green pt-2">
                      <p className="text-ui-base font-semibold text-primary-text">
                        Pencocokan Data
                      </p>
                      <p className="mt-1 text-ui-sm leading-4 text-secondary-text">
                        {isPondok
                          ? "Data Pondok dicocokkan berdasarkan nama dan kelas. Asal peserta menjadi pembeda identitas data."
                          : "Data Generus dicocokkan berdasarkan nama, desa, kelompok, dan kelas."}
                      </p>
                    </div>

                    <div className="border-t border-status-warning/20 pt-2">
                      <p className="text-ui-base font-semibold text-status-warning">
                        Catatan Pembaruan
                      </p>
                      <p className="mt-1 text-ui-sm leading-4 text-secondary-text">
                        Kolom opsional yang tidak tersedia pada file tidak
                        mengubah data lama. Namun, jika kolom tersedia tetapi
                        selnya kosong, nilai pada data lama dapat ikut
                        dikosongkan.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <input
                ref={inputRef}
                type="file"
                accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
                onChange={handleFileChange}
                disabled={loading}
                className="hidden"
              />

              {/* Desktop upload */}
              <div className="hidden items-stretch gap-5 md:grid md:grid-cols-[2fr_3fr] lg:gap-6">
                <div className="flex min-w-0 flex-col gap-3">
                  <div className="flex-1 rounded-xl border border-border-green bg-[#F8FAF8] p-3 sm:p-4">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-light-green text-primary-green">
                        <InfoIcon className="h-4 w-4" />
                      </div>

                      <p className="text-ui-lg font-semibold text-primary-text">
                        Ketentuan Format Kolom
                      </p>
                    </div>

                    <div className="mt-3 space-y-2.5 pl-10 text-ui-base leading-4 text-secondary-text">
                      {helpContent}
                      <p className="border-t border-border-green pt-2">
                        Tempat, Tahun Lahir, No HP, Pekerjaan, dan Alamat
                        merupakan data opsional. Kolom NO hanya berfungsi
                        sebagai nomor urut.
                      </p>
                    </div>
                  </div>

                  <div className="flex-1 rounded-xl border border-border-green bg-white p-3 sm:p-4">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-light-green text-primary-green">
                        <InfoIcon className="h-4 w-4" />
                      </div>

                      <p className="text-ui-lg font-semibold text-primary-text">
                        Pencocokan Data
                      </p>
                    </div>

                    <p className="mt-2 pl-10 text-ui-base leading-4 text-secondary-text">
                      {isPondok
                        ? "Data Pondok dicocokkan berdasarkan nama dan kelas. Asal peserta menjadi pembeda identitas data."
                        : "Data Generus dicocokkan berdasarkan nama, desa, kelompok, dan kelas."}
                    </p>
                  </div>
                </div>

                <div className="flex min-w-0 flex-col">
                  <div>
                    <p className="text-ui-lg font-semibold text-primary-text">
                      Pilih File Excel atau CSV
                    </p>
                    <p className="mt-1 text-ui-base leading-4 text-secondary-text">
                      Unggah file database {modeLabel} untuk menambahkan atau
                      memperbarui data.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => inputRef.current?.click()}
                    className="mt-4 flex min-h-47.5 w-full flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-[#C9D8CE] bg-[#F8FAF8] px-5 py-5 text-center transition hover:border-accent-green hover:bg-light-green/40 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border-green bg-white text-primary-green shadow-xs">
                      {file ? (
                        <CheckIcon className="h-5 w-5" />
                      ) : (
                        <UploadIcon className="h-5 w-5" />
                      )}
                    </div>

                    <p className="mt-4 max-w-full break-all text-ui-lg font-semibold text-primary-text">
                      {file ? file.name : "Pilih file"}
                    </p>

                    <p className="mt-1 text-ui-sm text-secondary-text">
                      {file
                        ? "Klik untuk mengganti file"
                        : "Klik untuk memilih file dari perangkat"}
                    </p>

                    <span className="mt-4 rounded-lg border border-border-green bg-white px-3 py-1.5 text-ui-sm font-medium text-primary-green">
                      Format .xlsx / .csv
                    </span>
                  </button>

                  <p className="mt-2 text-ui-sm leading-4 text-secondary-text">
                    Disarankan menggunakan file hasil Export Data agar susunan
                    kolom tetap sesuai.
                  </p>
                </div>
              </div>

              {/* Catatan pembaruan desktop */}
              <div className="hidden rounded-xl border border-status-warning/20 bg-status-warning-bg/50 p-3 sm:p-4 md:block">
                <div className="flex items-start gap-2.5">
                  <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-status-warning" />

                  <div className="min-w-0">
                    <p className="text-ui-lg font-semibold text-status-warning">
                      Catatan Pembaruan
                    </p>
                    <p className="mt-1 text-ui-base leading-4 text-secondary-text">
                      Kolom opsional yang tidak tersedia pada file tidak akan
                      mengubah data lama. Jika kolom tersedia tetapi selnya
                      kosong, nilai pada data lama dapat ikut dikosongkan.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Preview */}
          {step === "preview" && (
            <div className="space-y-3 sm:space-y-4">
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                <div className="rounded-xl border border-accent-green/30 bg-light-green px-2.5 py-2.5 sm:px-4 sm:py-3">
                  <p className="text-ui-sm font-medium uppercase tracking-wide text-hover-green">
                    Data Baru
                  </p>
                  <p className="mt-1 text-ui-lg font-bold tabular-nums text-primary-green">
                    {newCount}
                  </p>
                  <p className="text-ui-sm text-hover-green">ditambahkan</p>
                </div>

                <div className="rounded-xl border border-status-info/20 bg-status-info-bg px-2.5 py-2.5 sm:px-4 sm:py-3">
                  <p className="text-ui-sm font-medium uppercase tracking-wide text-status-info">
                    Diperbarui
                  </p>
                  <p className="mt-1 text-ui-lg font-bold tabular-nums text-status-info">
                    {updateCount}
                  </p>
                  <p className="text-ui-sm text-status-info">data lama</p>
                </div>

                <div
                  className={`rounded-xl border px-2.5 py-2.5 sm:px-4 sm:py-3 ${
                    reviewCount > 0
                      ? "border-status-warning/20 bg-status-warning-bg"
                      : "border-border-green bg-main-bg"
                  }`}
                >
                  <p
                    className={`text-ui-sm font-medium uppercase tracking-wide ${
                      reviewCount > 0
                        ? "text-status-warning"
                        : "text-secondary-text"
                    }`}
                  >
                    Perlu Ditinjau
                  </p>
                  <p
                    className={`mt-1 text-ui-lg font-bold tabular-nums ${
                      reviewCount > 0
                        ? "text-status-warning"
                        : "text-primary-text"
                    }`}
                  >
                    {reviewCount}
                  </p>
                  <p className="text-ui-sm text-secondary-text">baris</p>
                </div>
              </div>

              <div className="rounded-xl border border-border-green bg-main-bg px-3 py-2.5 sm:px-4 sm:py-3">
                <div className="flex items-start gap-2">
                  <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-secondary-text" />

                  <div>
                    <p className="text-ui-base font-semibold text-primary-text">
                      Hasil pencocokan data {modeLabel}
                    </p>
                    <p className="mt-1 text-ui-sm leading-4 text-secondary-text">
                      {newCount} data akan ditambahkan dan {updateCount} data
                      akan diperbarui.{" "}
                      {isPondok
                        ? "Data Pondok dicocokkan berdasarkan nama dan kelas."
                        : "Data Generus dicocokkan berdasarkan nama, desa, kelompok, dan kelas."}{" "}
                      Pembaruan hanya dilakukan jika ditemukan tepat satu
                      kecocokan.
                    </p>

                    {reviewCount > 0 && (
                      <p className="mt-1 text-ui-sm leading-4 text-status-warning">
                        {reviewCount} baris perlu diperiksa dan tidak boleh
                        diproses otomatis. Baris bermasalah ditampilkan pada
                        rincian validasi.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {(errors.length > 0 || warnings.length > 0) && (
                <div className="rounded-xl border border-border-green bg-white px-3 py-2.5 sm:px-4 sm:py-3">
                  <p className="text-ui-base font-semibold text-primary-text">
                    Ringkasan validasi
                  </p>
                  <p className="mt-1 text-ui-sm leading-4 text-secondary-text">
                    Kesalahan dan data ambigu tidak diproses. Peringatan
                    merupakan informasi tambahan yang perlu diperiksa sebelum
                    melanjutkan impor.
                  </p>
                </div>
              )}

              {errors.length > 0 && (
                <div className="rounded-xl border border-status-danger/20 bg-status-danger-bg p-3">
                  <div className="flex items-start gap-2">
                    <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-status-danger" />

                    <div className="min-w-0">
                      <p className="text-ui-base font-semibold text-status-danger">
                        Baris perlu diperiksa
                      </p>
                      <p className="mt-0.5 text-ui-sm leading-4 text-status-danger">
                        Baris berikut tidak akan diproses secara otomatis.
                      </p>
                    </div>
                  </div>

                  <div className="mt-2 max-h-36 space-y-1.5 overflow-y-auto border-t border-status-danger/20 pt-2">
                    {errors.map((item, index) => (
                      <div
                        key={`${item.rowNumber}-${index}`}
                        className="flex gap-2 text-ui-sm leading-4 text-status-danger"
                      >
                        <span className="shrink-0 font-semibold">
                          {item.rowNumber > 0
                            ? `Baris ${item.rowNumber}:`
                            : "Periksa:"}
                        </span>
                        <span>{item.message}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {warnings.length > 0 && (
                <div className="rounded-xl border border-status-warning/20 bg-status-warning-bg p-3">
                  <div className="flex items-start gap-2">
                    <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-status-warning" />

                    <div className="min-w-0">
                      <p className="text-ui-base font-semibold text-status-warning">
                        Peringatan data
                      </p>
                      <p className="mt-0.5 text-ui-sm leading-4 text-secondary-text">
                        Periksa kembali data opsional, tahun lahir, nomor HP,
                        dan kelas jika ada peringatan.
                      </p>
                    </div>
                  </div>

                  <div className="mt-2 max-h-36 space-y-1.5 overflow-y-auto border-t border-status-warning/20 pt-2">
                    {warnings.map((item, index) => (
                      <div
                        key={`${item.rowNumber}-${index}`}
                        className="flex gap-2 text-ui-sm leading-4 text-secondary-text"
                      >
                        <span className="shrink-0 font-semibold text-status-warning">
                          {item.rowNumber > 0
                            ? `Baris ${item.rowNumber}:`
                            : "Periksa:"}
                        </span>
                        <span>{item.message}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {previewData.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-ui-base font-semibold text-primary-text">
                        Preview Data {modeLabel}
                      </p>
                      <p className="mt-0.5 text-ui-sm text-secondary-text">
                        Periksa status setiap baris sebelum mengimpor.
                      </p>
                    </div>

                    <Badge variant="neutral" size="sm">
                      {previewData.length} baris
                    </Badge>
                  </div>

                  <DataTable
                    columns={previewColumns}
                    data={previewData.slice(0, 8)}
                    keyExtractor={(item, index) =>
                      `${item.asal_peserta}-${item.nama}-${item.desa}-${item.kelompok}-${item.kelas}-${index}`
                    }
                    caption={`Preview data ${modeLabel} sebelum impor`}
                  />

                  {previewData.length > 8 && (
                    <p className="text-ui-sm text-secondary-text">
                      Menampilkan 8 dari {previewData.length} baris yang dapat
                      diproses.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <footer className="relative z-10 flex shrink-0 flex-col-reverse gap-2 border-t border-border-green bg-main-bg px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-3.5">
          <p className="text-ui-sm leading-4 text-secondary-text">
            {step === "preview"
              ? `${totalReady} baris siap diproses`
              : `Periksa data ${modeLabel} sebelum menjalankan impor.`}
          </p>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={step === "preview" ? resetFile : onClose}
              disabled={loading}
            >
              {step === "preview" ? "Ganti File" : "Batal"}
            </Button>

            {step === "upload" ? (
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={handlePreview}
                disabled={!file || loading}
                isLoading={loading}
              >
                {loading ? "Memeriksa..." : "Periksa Data"}
              </Button>
            ) : (
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={handleImport}
                disabled={!canImport}
                isLoading={loading}
              >
                {loading ? "Mengimpor..." : `Proses ${totalReady} Data`}
              </Button>
            )}
          </div>
        </footer>
      </div>
    </ModalWrapper>
  );
}
