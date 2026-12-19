"use client";

import { useMemo, useState } from "react";

import type { Kegiatan } from "../../../backend/kegiatan/types";
import type { MonitoringPresensi } from "../../../backend/presensi/types";

import { hitungRekapitulasiBeritaAcara } from "../../../backend/presensi/beritaAcaraData";

import {
  downloadBeritaAcaraDocxFile,
  formatRentangTanggalBeritaAcara,
  formatRupiahIndonesia,
  type PemateriRow,
} from "../../../backend/presensi/beritaAcaraDocx";

import {
  ModalWrapper,
  FormInput,
  Button,
  IconButton,
  AlertCircleIcon,
  InfoIcon,
  PlusIcon,
  DeleteIcon,
  DownloadIcon,
} from "../../common";

type Props = {
  kegiatan: Kegiatan;
  monitoringData: MonitoringPresensi | null;
  onClose: () => void;
};

const DEFAULT_PEMATERI_ROW: PemateriRow = {
  waktu: "",
  materi: "",
  petugas: "",
  keterangan: "",
};

const LABEL_CLASS =
  "mb-1.5 block text-ui-sm font-semibold leading-4 text-primary-text";

const TABLE_INPUT_CLASS =
  "h-8 w-full min-w-0 rounded-lg border border-border-green bg-white px-2 text-ui-sm text-primary-text outline-none transition placeholder:text-secondary-text/70 focus:border-primary-green focus:ring-2 focus:ring-primary-green/10 disabled:cursor-not-allowed disabled:bg-main-bg";

function SectionTitle({
  title,
  description,
  optional = false,
}: {
  title: string;
  description?: string;
  optional?: boolean;
}) {
  return (
    <div className="mb-2.5 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h3 className="text-ui-base font-semibold text-primary-text">
          {title}
        </h3>

        {description && (
          <p className="mt-1 text-ui-sm leading-4 text-secondary-text">
            {description}
          </p>
        )}
      </div>

      {optional && (
        <span className="shrink-0 text-ui-sm text-secondary-text">
          Opsional
        </span>
      )}
    </div>
  );
}

export default function BeritaAcaraModal({
  kegiatan,
  monitoringData,
  onClose,
}: Props) {
  const [pembawaAcara, setPembawaAcara] = useState("");
  const [petugas, setPetugas] = useState("");
  const [jabatanPenandatangan, setJabatanPenandatangan] = useState("");
  const [namaPenandatangan, setNamaPenandatangan] = useState("");

  const [pemateriList, setPemateriList] = useState<PemateriRow[]>([
    { ...DEFAULT_PEMATERI_ROW },
  ]);

  const [infaqAmplop, setInfaqAmplop] = useState(0);
  const [infaqPpg, setInfaqPpg] = useState(0);
  const [infaqPresensi, setInfaqPresensi] = useState(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const totalInfaq = useMemo(() => {
    const amplop =
      Number.isFinite(infaqAmplop) && infaqAmplop >= 0 ? infaqAmplop : 0;

    const ppg = Number.isFinite(infaqPpg) && infaqPpg >= 0 ? infaqPpg : 0;

    const presensi =
      Number.isFinite(infaqPresensi) && infaqPresensi >= 0 ? infaqPresensi : 0;

    return amplop + ppg + presensi;
  }, [infaqAmplop, infaqPpg, infaqPresensi]);

  function handleAddPemateriRow() {
    setPemateriList((prev) => [...prev, { ...DEFAULT_PEMATERI_ROW }]);
  }

  function handleRemovePemateriRow(index: number) {
    setPemateriList((prev) => {
      if (prev.length <= 1) {
        return [{ ...DEFAULT_PEMATERI_ROW }];
      }

      return prev.filter((_, i) => i !== index);
    });
  }

  function handlePemateriChange(
    index: number,
    field: keyof PemateriRow,
    value: string,
  ) {
    setPemateriList((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
    );
  }

  function parseNumberInput(value: string): number {
    const cleaned = value.replace(/\D/g, "");

    if (!cleaned) return 0;

    const number = parseInt(cleaned, 10);

    return Number.isFinite(number) && number >= 0 ? number : 0;
  }

  async function handleDownload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    setError("");

    if (!pembawaAcara.trim()) {
      setError("Nama Pembawa Acara wajib diisi.");
      return;
    }

    if (!petugas.trim()) {
      setError("Nama Petugas wajib diisi.");
      return;
    }

    if (!jabatanPenandatangan.trim()) {
      setError("Jabatan Penandatangan wajib diisi.");
      return;
    }

    if (!namaPenandatangan.trim()) {
      setError("Nama Penandatangan wajib diisi.");
      return;
    }

    if (!monitoringData) {
      setError("Data presensi kegiatan belum tersedia.");
      return;
    }

    setLoading(true);

    try {
      const rekap = hitungRekapitulasiBeritaAcara(monitoringData.peserta);

      await downloadBeritaAcaraDocxFile(
        {
          nama: kegiatan.nama,
          tanggal_mulai: kegiatan.tanggal_mulai,
          tanggal_selesai: kegiatan.tanggal_selesai,
          lokasi: kegiatan.lokasi,
        },
        rekap,
        {
          pembawaAcara: pembawaAcara.trim(),
          petugas: petugas.trim(),
          kyaiDesa: namaPenandatangan.trim(),
          jabatanKyai: jabatanPenandatangan.trim(),
          pemateriList,
          infaqAmplop,
          infaqPpg,
          infaqPresensi,
          totalInfaq,
        },
      );

      onClose();
    } catch (err) {
      console.error("Gagal membuat dokumen Berita Acara:", err);

      setError(
        err instanceof Error
          ? `Gagal membuat dokumen: ${err.message}`
          : "Terjadi kesalahan saat membuat file Berita Acara.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <ModalWrapper onClose={onClose} ariaLabel="Berita acara kegiatan" size="lg">
      <form
        onSubmit={handleDownload}
        className="flex max-h-[90dvh] min-h-0 w-full flex-col overflow-hidden bg-white"
      >
        {/* Header */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border-green px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border-green bg-light-green text-primary-green">
              <DownloadIcon className="h-4 w-4" />
            </div>

            <div className="min-w-0">
              <h2 className="text-ui-lg font-semibold leading-5 text-primary-text">
                Unduh Berita Acara Kegiatan
              </h2>

              <p className="mt-0.5 truncate text-ui-sm leading-4 text-secondary-text">
                {kegiatan.nama} ·{" "}
                {formatRentangTanggalBeritaAcara(
                  kegiatan.tanggal_mulai,
                  kegiatan.tanggal_selesai,
                )}
              </p>
            </div>
          </div>

          <IconButton
            type="button"
            label="Tutup"
            variant="ghost"
            size="sm"
            disabled={loading}
            onClick={onClose}
          >
            <span className="text-ui-lg leading-none">×</span>
          </IconButton>
        </header>

        {/* Content */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-3.5 sm:px-5 sm:py-4">
          {/* Error */}
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5"
            >
              <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-status-danger" />

              <p className="text-ui-sm leading-5 text-status-danger">{error}</p>
            </div>
          )}

          {/* Information */}
          <div className="flex items-start gap-2 rounded-xl border border-accent-green/30 bg-light-green/60 px-3 py-2.5">
            <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary-green" />

            <p className="text-ui-sm leading-5 text-hover-green">
              Dokumen Berita Acara dibuat dalam format Word (.docx) portrait dan
              dapat diedit kembali sebelum dicetak atau ditandatangani.
            </p>
          </div>

          {/* Petugas dan penandatangan */}
          <section>
            <SectionTitle title="Petugas Acara & Penandatangan" />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormInput
                label="Pembawa Acara"
                name="pembawa-acara"
                value={pembawaAcara}
                onChange={(event) => setPembawaAcara(event.target.value)}
                placeholder="Masukkan nama pembawa acara"
                required
                disabled={loading}
              />

              <FormInput
                label="Petugas / Pembuat"
                name="nama-petugas"
                value={petugas}
                onChange={(event) => setPetugas(event.target.value)}
                placeholder="Masukkan nama petugas"
                required
                disabled={loading}
              />

              <FormInput
                label="Jabatan Penandatangan"
                name="jabatan-penandatangan"
                value={jabatanPenandatangan}
                onChange={(event) =>
                  setJabatanPenandatangan(event.target.value)
                }
                placeholder="Contoh: Kyai Desa"
                required
                disabled={loading}
              />

              <FormInput
                label="Nama Penandatangan"
                name="nama-penandatangan"
                value={namaPenandatangan}
                onChange={(event) => setNamaPenandatangan(event.target.value)}
                placeholder="Masukkan nama penandatangan"
                required
                disabled={loading}
              />
            </div>

            <p className="mt-2 text-ui-xs text-secondary-text">
              * Seluruh data petugas dan penandatangan wajib diisi.
            </p>
          </section>

          {/* Pemateri */}
          <section className="border-t border-border-green pt-3">
            <div className="mb-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-ui-base font-semibold text-primary-text">
                  Daftar Pemateri
                </h3>

                <p className="mt-1 text-ui-sm leading-4 text-secondary-text">
                  Isi sesi materi atau biarkan kosong jika akan diisi manual.
                </p>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                leftIcon={<PlusIcon className="h-3.5 w-3.5" />}
                disabled={loading}
                onClick={handleAddPemateriRow}
              >
                Tambah Baris
              </Button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-border-green">
              <table className="w-full min-w-125 border-collapse text-left text-ui-sm">
                <thead>
                  <tr className="border-b border-border-green bg-main-bg text-ui-xs font-semibold uppercase tracking-wide text-secondary-text">
                    <th className="w-9 px-2.5 py-2 text-center">No.</th>
                    <th className="w-28 px-2 py-2">Waktu</th>
                    <th className="px-2 py-2">Materi</th>
                    <th className="w-32 px-2 py-2">Petugas</th>
                    <th className="w-28 px-2 py-2">Keterangan</th>
                    <th className="w-10 px-2 py-2 text-center">Aksi</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-border-green bg-white">
                  {pemateriList.map((row, index) => (
                    <tr
                      key={index}
                      className="transition-colors hover:bg-main-bg/60"
                    >
                      <td className="px-2.5 py-1.5 text-center font-medium tabular-nums text-secondary-text">
                        {index + 1}
                      </td>

                      <td className="px-1.5 py-1.5">
                        <input
                          type="text"
                          value={row.waktu}
                          onChange={(e) =>
                            handlePemateriChange(index, "waktu", e.target.value)
                          }
                          placeholder="08:00 - 09:00"
                          disabled={loading}
                          className={TABLE_INPUT_CLASS}
                        />
                      </td>

                      <td className="px-1.5 py-1.5">
                        <input
                          type="text"
                          value={row.materi}
                          onChange={(e) =>
                            handlePemateriChange(
                              index,
                              "materi",
                              e.target.value,
                            )
                          }
                          placeholder="Judul materi"
                          disabled={loading}
                          className={TABLE_INPUT_CLASS}
                        />
                      </td>

                      <td className="px-1.5 py-1.5">
                        <input
                          type="text"
                          value={row.petugas}
                          onChange={(e) =>
                            handlePemateriChange(
                              index,
                              "petugas",
                              e.target.value,
                            )
                          }
                          placeholder="Nama pemateri"
                          disabled={loading}
                          className={TABLE_INPUT_CLASS}
                        />
                      </td>

                      <td className="px-1.5 py-1.5">
                        <input
                          type="text"
                          value={row.keterangan}
                          onChange={(e) =>
                            handlePemateriChange(
                              index,
                              "keterangan",
                              e.target.value,
                            )
                          }
                          placeholder="Keterangan"
                          disabled={loading}
                          className={TABLE_INPUT_CLASS}
                        />
                      </td>

                      <td className="px-1 py-1.5 text-center">
                        <IconButton
                          type="button"
                          label={`Hapus baris pemateri ${index + 1}`}
                          variant="danger"
                          size="sm"
                          disabled={loading}
                          onClick={() => handleRemovePemateriRow(index)}
                        >
                          <DeleteIcon className="h-3.5 w-3.5" />
                        </IconButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Infak */}
          <section className="border-t border-border-green pt-3">
            <SectionTitle title="Rekapitulasi Infak" optional />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                {
                  id: "infaq-amplop",
                  label: "Infaq Amplop",
                  value: infaqAmplop,
                  onChange: setInfaqAmplop,
                },
                {
                  id: "infaq-ppg",
                  label: "Infaq PPG",
                  value: infaqPpg,
                  onChange: setInfaqPpg,
                },
                {
                  id: "infaq-presensi",
                  label: "Infaq Presensi",
                  value: infaqPresensi,
                  onChange: setInfaqPresensi,
                },
              ].map((item) => (
                <div key={item.id} className="min-w-0">
                  <label htmlFor={item.id} className={LABEL_CLASS}>
                    {item.label}
                  </label>

                  <div className="relative">
                    <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-ui-sm text-secondary-text">
                      Rp
                    </span>

                    <input
                      id={item.id}
                      type="text"
                      inputMode="numeric"
                      value={
                        item.value ? item.value.toLocaleString("id-ID") : ""
                      }
                      onChange={(e) =>
                        item.onChange(parseNumberInput(e.target.value))
                      }
                      placeholder="0"
                      disabled={loading}
                      className="h-9 w-full min-w-0 rounded-xl border border-border-green bg-white pl-8 pr-3 text-ui-sm text-primary-text outline-none transition placeholder:text-secondary-text/70 focus:border-primary-green focus:ring-2 focus:ring-primary-green/10 disabled:cursor-not-allowed disabled:bg-main-bg"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-border-green bg-main-bg px-3.5 py-3">
              <span className="text-ui-sm font-semibold text-primary-text">
                Jumlah Total Infak
              </span>

              <span className="text-ui-lg font-bold tabular-nums text-primary-green">
                {formatRupiahIndonesia(totalInfaq)}
              </span>
            </div>
          </section>
        </div>

        {/* Footer */}
        <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-border-green bg-main-bg px-4 py-3 sm:px-5">
          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={loading}
            onClick={onClose}
          >
            Batal
          </Button>

          <Button
            type="submit"
            variant="primary"
            size="md"
            leftIcon={<DownloadIcon className="h-4 w-4" />}
            isLoading={loading}
            disabled={loading}
          >
            {loading ? "Memproses..." : "Unduh Berita Acara"}
          </Button>
        </footer>
      </form>
    </ModalWrapper>
  );
}
