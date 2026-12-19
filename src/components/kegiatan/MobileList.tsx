"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import {
  formatJam,
  formatTanggal,
  getKegiatanStatus,
} from "../../backend/kegiatan/format";

import type { Kegiatan } from "../../backend/kegiatan/types";

import {
  Badge,
  StatusBadge,
  EmptyState,
  IconButton,
  CalendarIcon,
  ClockIcon,
  LocationIcon,
  EditIcon,
  DeleteIcon,
  CreatorText,
  ScanButton,
  ResultCount,
} from "../common";

type Props = {
  data: Kegiatan[];
  onEdit: (kegiatan: Kegiatan) => void;
  onDelete: (kegiatan: Kegiatan) => void;
  onScanQR: (kegiatan: Kegiatan) => void;
};

function getScanWindow(
  kegiatan: Kegiatan,
  now: number,
): { enabled: boolean; reason: string } {
  const { tanggal_mulai, tanggal_selesai, jam_mulai, jam_selesai } = kegiatan;

  if (!tanggal_mulai || !tanggal_selesai || !jam_mulai || !jam_selesai) {
    return {
      enabled: false,
      reason: "Waktu kegiatan belum lengkap",
    };
  }

  const start = new Date(
    `${tanggal_mulai}T${jam_mulai.slice(0, 5)}:00+07:00`,
  ).getTime();

  const end = new Date(
    `${tanggal_selesai}T${jam_selesai.slice(0, 5)}:00+07:00`,
  ).getTime();

  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return {
      enabled: false,
      reason: "Waktu kegiatan tidak valid",
    };
  }

  if (now < start - 30 * 60 * 1000) {
    return {
      enabled: false,
      reason: "Scan QR dibuka 30 menit sebelum kegiatan dimulai",
    };
  }

  if (now >= end) {
    return {
      enabled: false,
      reason: "Kegiatan sudah selesai",
    };
  }

  return {
    enabled: true,
    reason: "Scan QR tersedia",
  };
}

function DetailColumn({
  icon,
  label,
  children,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex min-w-0 items-center gap-1 text-secondary-text">
        <span className="flex shrink-0 items-center justify-center">
          {icon}
        </span>

        <span className="truncate text-ui-xs font-semibold uppercase tracking-[0.04em]">
          {label}
        </span>
      </div>

      <div className="min-w-0 text-ui-sm leading-4 text-secondary-text">
        {children}
      </div>
    </div>
  );
}

export default function MobileList({
  data,
  onEdit,
  onDelete,
  onScanQR,
}: Props) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 15000);

    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="space-y-3 md:hidden">
      {/* Header daftar kegiatan */}
      <div className="overflow-hidden rounded-2xl border border-border-green bg-white shadow-xs">
        <div className="flex items-center justify-between gap-3 px-3.5 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border-green bg-light-green text-primary-green">
              <CalendarIcon className="h-4 w-4" />
            </div>

            <div className="min-w-0">
              <h2 className="text-ui-base font-semibold tracking-tight text-primary-text">
                Daftar Kegiatan
              </h2>

              <p className="mt-0.5 text-ui-sm leading-3.5 text-secondary-text">
                Informasi jadwal dan pengelolaan presensi
              </p>
            </div>
          </div>

          <ResultCount
            count={data.length}
            label="Kegiatan"
            className="my-0 shrink-0"
          />
        </div>
      </div>

      {/* Daftar kegiatan */}
      {data.length === 0 ? (
        <div className="overflow-hidden rounded-2xl border border-border-green bg-white shadow-xs">
          <EmptyState
            title="Belum ada kegiatan"
            description="Data kegiatan akan ditampilkan di sini."
          />
        </div>
      ) : (
        <ul aria-label="Daftar kegiatan" className="space-y-3">
          {data.map((item) => {
            const itemStatus = getKegiatanStatus(
              item.tanggal_mulai,
              item.tanggal_selesai,
              item.jam_mulai,
              item.jam_selesai,
            );

            const scanWindow = getScanWindow(item, now);

            const tanggalMulai = formatTanggal(item.tanggal_mulai);

            const tanggalSelesai =
              item.tanggal_selesai !== item.tanggal_mulai
                ? formatTanggal(item.tanggal_selesai)
                : null;

            const asalPeserta = item.asal_peserta?.length
              ? item.asal_peserta
              : ["Umum"];

            return (
              <li
                key={item.id}
                className="group overflow-hidden rounded-2xl border border-border-green bg-white shadow-xs transition-colors duration-150 hover:border-accent-green/50"
              >
                <div className="p-3.5">
                  {/* Nama dan status */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="mb-0.5 text-ui-xs font-semibold uppercase tracking-widest text-primary-green">
                        Kegiatan
                      </p>

                      <h3 className="wrap-break-word text-ui-lg font-bold leading-normal tracking-[-0.01em] text-primary-text transition-colors group-hover:text-primary-green">
                        {item.nama}
                      </h3>

                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {asalPeserta.map((asal) => (
                          <Badge
                            key={asal}
                            variant={asal === "Pondok" ? "success" : "neutral"}
                            size="sm"
                          >
                            {asal}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="shrink-0 pt-0.5">
                      <StatusBadge status={itemStatus} />
                    </div>
                  </div>

                  <div
                    aria-hidden="true"
                    className="mb-3 mt-2 h-px w-full bg-border-green"
                  />

                  {/* Detail kegiatan */}
                  <div className="grid grid-cols-3 gap-2">
                    <DetailColumn
                      icon={<CalendarIcon className="h-3 w-3" />}
                      label="Tanggal"
                    >
                      <p className="wrap-break-word font-semibold text-primary-text">
                        {tanggalMulai}
                      </p>

                      {tanggalSelesai && (
                        <p className="mt-0.5 wrap-break-word text-ui-xs text-secondary-text">
                          s.d. {tanggalSelesai}
                        </p>
                      )}
                    </DetailColumn>

                    <div className="min-w-0 border-l border-border-green pl-2">
                      <DetailColumn
                        icon={<ClockIcon className="h-3 w-3" />}
                        label="Waktu"
                      >
                        <p className="wrap-break-word font-semibold tabular-nums text-primary-text">
                          {formatJam(item.jam_mulai)}
                        </p>

                        <p className="wrap-break-word text-ui-xs text-secondary-text">
                          s.d. {formatJam(item.jam_selesai)}
                        </p>
                      </DetailColumn>
                    </div>

                    <div className="min-w-0 border-l border-border-green pl-2">
                      <DetailColumn
                        icon={<LocationIcon className="h-3 w-3" />}
                        label="Lokasi"
                      >
                        <p className="wrap-break-word text-secondary-text">
                          {item.lokasi || (
                            <span className="italic text-secondary-text">
                              Belum ditentukan
                            </span>
                          )}
                        </p>
                      </DetailColumn>
                    </div>
                  </div>

                  {/* Creator */}
                  <div className="mt-3 border-t border-border-green pt-2.5">
                    <CreatorText
                      kegiatan={item}
                      className="text-ui-sm leading-4 text-secondary-text"
                    />
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 border-t border-border-green bg-main-bg p-3">
                  <div className="min-w-0 flex-1">
                    <ScanButton
                      label={scanWindow.enabled ? "Scan QR" : scanWindow.reason}
                      onClick={() => {
                        if (!getScanWindow(item, Date.now()).enabled) return;
                        onScanQR(item);
                      }}
                      large
                      disabled={!scanWindow.enabled}
                    />
                  </div>

                  <IconButton
                    label={`Edit ${item.nama}`}
                    variant="neutral"
                    size="sm"
                    onClick={() => onEdit(item)}
                  >
                    <EditIcon className="h-4 w-4" />
                  </IconButton>

                  <IconButton
                    label={`Hapus ${item.nama}`}
                    variant="danger"
                    size="sm"
                    onClick={() => onDelete(item)}
                  >
                    <DeleteIcon className="h-4 w-4" />
                  </IconButton>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
