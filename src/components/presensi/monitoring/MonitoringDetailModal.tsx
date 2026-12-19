"use client";

import { MonitoringPeserta } from "../../../backend/presensi/types";

import {
  ModalWrapper,
  Button,
  IconButton,
  CloseIcon,
  DetailIcon,
} from "../../common";

import MonitoringStatusBadge from "./MonitoringStatusBadge";

type Props = {
  peserta: MonitoringPeserta | null;
  onClose: () => void;
};

function formatWaktuCheckin(waktu: string | null) {
  if (!waktu) {
    return "-";
  }

  const date = new Date(waktu);

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function DetailItem({
  label,
  children,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <p className="text-ui-sm font-semibold uppercase tracking-wider text-secondary-text">
        {label}
      </p>

      <div className="mt-0.5 text-ui-lg font-medium text-primary-text">
        {children}
      </div>
    </div>
  );
}

export default function MonitoringDetailModal({ peserta, onClose }: Props) {
  if (!peserta) {
    return null;
  }

  return (
    <ModalWrapper
      onClose={onClose}
      size="md"
      ariaLabel="Detail presensi peserta"
      className="max-h-[90dvh] overflow-hidden"
    >
      <div className="flex min-w-0 flex-col">
        {/* HEADER */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border-green px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-accent-green/30 bg-hover-green text-primary-green">
              <DetailIcon className="h-4 w-4" />
            </div>

            <div className="min-w-0">
              <h2 className="text-ui-lg font-semibold tracking-tight text-primary-text">
                Detail Presensi
              </h2>

              <p className="text-ui-base text-secondary-text">
                Informasi presensi peserta kegiatan
              </p>
            </div>
          </div>

          <IconButton
            type="button"
            variant="ghost"
            size="sm"
            label="Tutup"
            onClick={onClose}
          >
            <CloseIcon className="h-4 w-4" />
          </IconButton>
        </div>

        {/* CONTENT */}
        <div className="max-h-[calc(90dvh-145px)] min-h-0 space-y-4 overflow-y-auto overscroll-contain px-5 py-5">
          {/* INFORMASI PESERTA */}
          <section>
            <h3 className="mb-2 text-ui-lg font-semibold tracking-wide text-primary-text">
              Informasi Peserta
            </h3>

            <div className="rounded-xl border border-border-green bg-main-bg p-3.5">
              <div className="mb-3">
                <DetailItem label="Nama">
                  <p className="wrap-break-word font-bold">{peserta.nama}</p>
                </DetailItem>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                <DetailItem label="Desa">
                  <p className="truncate">{peserta.desa}</p>
                </DetailItem>

                <DetailItem label="Asal Peserta">
                  <p className="truncate">{peserta.asal_peserta || "Umum"}</p>
                </DetailItem>

                <DetailItem label="Kelompok">
                  <p className="truncate">{peserta.kelompok}</p>
                </DetailItem>

                <DetailItem label="Kelas">
                  <p className="truncate">{peserta.kelas}</p>
                </DetailItem>

                <DetailItem label="Status">
                  <div className="mt-1">
                    <MonitoringStatusBadge status={peserta.status} />
                  </div>
                </DetailItem>
              </div>
            </div>
          </section>

          {/* DETAIL PRESENSI */}
          <section>
            <h3 className="mb-2 text-ui-lg font-semibold tracking-wide text-primary-text">
              Detail Presensi
            </h3>

            <div className="rounded-xl border border-border-green bg-main-bg p-3.5">
              <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                <DetailItem label="Metode">
                  {peserta.metode === "qr"
                    ? "QR"
                    : peserta.metode === "manual"
                      ? "Manual"
                      : "-"}
                </DetailItem>

                <DetailItem label="Waktu Check-in">
                  <p className="wrap-break-word">
                    {formatWaktuCheckin(peserta.waktu_checkin)}
                  </p>
                </DetailItem>
              </div>
            </div>
          </section>

          {/* KETERANGAN */}
          <section className="border-t border-border-green pt-3">
            <h3 className="mb-2 text-ui-sm font-semibold uppercase tracking-wider text-secondary-text">
              Keterangan
            </h3>

            <div className="rounded-xl border border-border-green bg-main-bg p-3.5">
              <p className="wrap-break-word text-ui-lg leading-relaxed text-primary-text">
                {peserta.keterangan || "Tidak ada keterangan."}
              </p>
            </div>
          </section>
        </div>

        {/* FOOTER */}
        <div className="flex shrink-0 justify-end border-t border-border-green bg-main-bg/50 px-5 py-3.5">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </ModalWrapper>
  );
}
