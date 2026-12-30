"use client";

import { useState } from "react";

import type { Kegiatan } from "../../../backend/kegiatan/types";
import type { MonitoringPresensi } from "../../../backend/presensi/types";

import { hitungRekapitulasiBeritaAcara } from "../../../backend/presensi/beritaAcaraData";

import {
  downloadBeritaAcaraDocxFile,
  formatRentangTanggalBeritaAcara,
} from "../../../backend/presensi/beritaAcaraDocx";

import {
  ModalWrapper,
  Button,
  IconButton,
  AlertCircleIcon,
  DownloadIcon,
} from "../../common";

type Props = {
  kegiatan: Kegiatan;
  monitoringData: MonitoringPresensi | null;
  onClose: () => void;
};

export default function BeritaAcaraModal({
  kegiatan,
  monitoringData,
  onClose,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleDownload() {
    if (loading) return;

    setError("");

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
    <ModalWrapper
      onClose={onClose}
      ariaLabel="Unduh berita acara kegiatan"
      size="md"
    >
      <div className="flex max-h-[90dvh] w-full flex-col overflow-hidden bg-white">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border-green px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border-green bg-light-green text-primary-green">
              <DownloadIcon className="h-4 w-4" />
            </div>

            <div className="min-w-0">
              <h2 className="text-ui-lg font-semibold leading-5 text-primary-text">
                Berita Acara
              </h2>

              <p className="mt-0.5 text-ui-sm text-secondary-text">
                Unduh rekapitulasi presensi kegiatan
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

        <div className="space-y-4 px-4 py-5 sm:px-5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5"
            >
              <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-status-danger" />

              <p className="text-ui-sm leading-5 text-status-danger">{error}</p>
            </div>
          )}

          <div className="rounded-xl border border-border-green bg-light-green/50 p-4">
            <p className="text-ui-xs font-semibold uppercase tracking-wide text-secondary-text">
              Nama Pengajian
            </p>

            <h3 className="mt-1.5 text-ui-lg font-semibold leading-6 text-primary-text">
              {kegiatan.nama}
            </h3>

            <p className="mt-2 text-ui-sm text-secondary-text">
              {formatRentangTanggalBeritaAcara(
                kegiatan.tanggal_mulai,
                kegiatan.tanggal_selesai,
              )}
            </p>

            {kegiatan.lokasi && (
              <p className="mt-1 text-ui-sm text-secondary-text">
                {kegiatan.lokasi}
              </p>
            )}
          </div>

          <p className="text-ui-sm leading-5 text-secondary-text">
            Dokumen Word akan berisi judul pengajian dan tabel rekapitulasi
            presensi berdasarkan data monitoring kegiatan.
          </p>
        </div>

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
            type="button"
            variant="primary"
            size="md"
            leftIcon={<DownloadIcon className="h-4 w-4" />}
            isLoading={loading}
            disabled={loading || !monitoringData}
            onClick={handleDownload}
          >
            {loading ? "Memproses..." : "Unduh Berita Acara"}
          </Button>
        </footer>
      </div>
    </ModalWrapper>
  );
}
