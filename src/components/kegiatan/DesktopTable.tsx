"use client";

import { useEffect, useState } from "react";

import {
  formatJam,
  formatTanggal,
  getKegiatanStatus,
} from "../../backend/kegiatan/format";

import type {
  Kegiatan,
  SortConfig,
  SortKey,
} from "../../backend/kegiatan/types";

import {
  Badge,
  StatusBadge,
  EmptyState,
  DataTable,
  CreatorText,
  ScanButton,
  IconButton,
  CalendarIcon,
  ClockIcon,
  LocationIcon,
  EditIcon,
  DeleteIcon,
  SortIcon,
  ResultCount,
} from "../common";

import type { DataTableColumn } from "../common";

type Props = {
  data: Kegiatan[];
  sort: SortConfig;
  onSort: (key: SortKey) => void;
  onEdit: (kegiatan: Kegiatan) => void;
  onDelete: (kegiatan: Kegiatan) => void;
  onScanQR: (kegiatan: Kegiatan) => void;
};

const HEADER_CELL =
  "!px-3.5 !py-3 !text-left !text-ui-sm !font-semibold !uppercase !tracking-[0.07em] !text-secondary-text";

const BODY_CELL = "!px-3.5 !py-4 !align-middle";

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

function RowNumber({ value }: { value: number }) {
  return (
    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-main-bg px-1 text-ui-sm font-medium tabular-nums text-secondary-text transition-colors group-hover:bg-light-green group-hover:text-primary-green">
      {value}
    </span>
  );
}

function SortableHeader({
  label,
  sortKey,
  sort,
  onSort,
}: {
  label: string;
  sortKey: SortKey;
  sort: SortConfig;
  onSort: (key: SortKey) => void;
}) {
  const active = sort?.key === sortKey;

  return (
    <button
      type="button"
      onClick={() => onSort(sortKey)}
      aria-label={`Urutkan berdasarkan ${label}`}
      aria-sort={
        active
          ? sort.direction === "asc"
            ? "ascending"
            : "descending"
          : "none"
      }
      className={[
        "group inline-flex min-h-7 items-center gap-1.5 rounded-md",
        "transition-colors hover:text-primary-green",
        "focus-visible:outline-none focus-visible:ring-2",
        "focus-visible:ring-primary-green focus-visible:ring-offset-2",
        active ? "text-primary-green" : "",
      ].join(" ")}
    >
      {label}
      <SortIcon
        direction={active ? sort.direction : "none"}
        className="h-3.5 w-3.5 shrink-0"
      />
    </button>
  );
}

export default function DesktopTable({
  data,
  sort,
  onSort,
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

  const columns: DataTableColumn<Kegiatan>[] = [
    {
      key: "nomor",
      header: "No.",
      headerClassName: `${HEADER_CELL} !w-[5%] !text-center`,
      className: `${BODY_CELL} !w-[5%] !px-3 !text-center`,
      cell: (_, index) => <RowNumber value={index + 1} />,
    },
    {
      key: "nama",
      header: (
        <SortableHeader
          label="Nama Kegiatan"
          sortKey="nama"
          sort={sort}
          onSort={onSort}
        />
      ),
      headerClassName: `${HEADER_CELL} !w-[25%]`,
      className: `${BODY_CELL} !w-[25%]`,
      cell: (item) => {
        const asalPeserta = item.asal_peserta?.length
          ? item.asal_peserta
          : ["Umum"];

        return (
          <>
            <p className="wrap-break-word text-ui-base font-semibold leading-[1.6] text-primary-text transition-colors group-hover:text-primary-green">
              {item.nama}
            </p>

            <div className="mt-1 flex flex-wrap gap-1">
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

            <div className="mt-1">
              <CreatorText
                kegiatan={item}
                className="text-ui-sm leading-4 text-secondary-text"
              />
            </div>
          </>
        );
      },
    },
    {
      key: "tanggal",
      header: (
        <SortableHeader
          label="Tanggal"
          sortKey="tanggal_mulai"
          sort={sort}
          onSort={onSort}
        />
      ),
      headerClassName: `${HEADER_CELL} !w-[15%]`,
      className: `${BODY_CELL} !w-[15%]`,
      cell: (item) => {
        const tanggalMulai = formatTanggal(item.tanggal_mulai);

        const tanggalSelesai =
          item.tanggal_selesai !== item.tanggal_mulai
            ? formatTanggal(item.tanggal_selesai)
            : null;

        return (
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-main-bg text-secondary-text transition-colors group-hover:bg-light-green group-hover:text-primary-green">
              <CalendarIcon className="h-3.5 w-3.5" />
            </span>

            <div className="min-w-0 pt-0.5">
              <p className="text-ui-base font-medium leading-4 text-primary-text">
                {tanggalMulai}
              </p>

              {tanggalSelesai && (
                <p className="mt-1 text-ui-sm leading-3.5 text-secondary-text">
                  s.d. {tanggalSelesai}
                </p>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: "waktu",
      header: (
        <SortableHeader
          label="Waktu"
          sortKey="jam_mulai"
          sort={sort}
          onSort={onSort}
        />
      ),
      headerClassName: `${HEADER_CELL} !w-[12%]`,
      className: `${BODY_CELL} !w-[12%]`,
      cell: (item) => (
        <div className="flex items-start gap-2">
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-main-bg text-secondary-text transition-colors group-hover:bg-light-green group-hover:text-primary-green">
            <ClockIcon className="h-3.5 w-3.5" />
          </span>

          <div className="min-w-0 pt-0.5">
            <p className="whitespace-nowrap text-ui-base font-medium leading-4 tabular-nums text-primary-text">
              {formatJam(item.jam_mulai)}
            </p>

            <p className="mt-1 whitespace-nowrap text-ui-sm leading-3.5 tabular-nums text-secondary-text">
              s.d. {formatJam(item.jam_selesai)}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "lokasi",
      header: (
        <SortableHeader
          label="Lokasi"
          sortKey="lokasi"
          sort={sort}
          onSort={onSort}
        />
      ),
      headerClassName: `${HEADER_CELL} !w-[19%]`,
      className: `${BODY_CELL} !w-[19%]`,
      cell: (item) => (
        <div className="flex items-start gap-2">
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-main-bg text-secondary-text transition-colors group-hover:bg-light-green group-hover:text-primary-green">
            <LocationIcon className="h-3.5 w-3.5" />
          </span>

          <span className="min-w-0 wrap-break-word pt-1 text-ui-base leading-4.5 text-secondary-text">
            {item.lokasi || (
              <span className="italic text-secondary-text">
                Belum ditentukan
              </span>
            )}
          </span>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      headerClassName: `${HEADER_CELL} !w-[10%]`,
      className: `${BODY_CELL} !w-[10%]`,
      cell: (item) => {
        const itemStatus = getKegiatanStatus(
          item.tanggal_mulai,
          item.tanggal_selesai,
          item.jam_mulai,
          item.jam_selesai,
        );

        return <StatusBadge status={itemStatus} />;
      },
    },
    {
      key: "aksi",
      header: "Aksi",
      headerClassName: `${HEADER_CELL} !w-[14%] !text-right`,
      className: `${BODY_CELL} !w-[14%] !px-3`,
      cell: (item) => {
        const scanWindow = getScanWindow(item, now);

        return (
          <div className="flex items-center justify-end gap-1">
            <ScanButton
              label={
                scanWindow.enabled
                  ? `Scan QR untuk ${item.nama}`
                  : scanWindow.reason
              }
              disabled={!scanWindow.enabled}
              onClick={() => {
                if (!getScanWindow(item, Date.now()).enabled) return;
                onScanQR(item);
              }}
            />

            <span
              aria-hidden="true"
              className="mx-0.5 h-5 w-px shrink-0 bg-border-green"
            />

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
        );
      },
    },
  ];

  return (
    <section
      aria-label="Daftar kegiatan"
      className="hidden overflow-hidden rounded-2xl border border-border-green bg-white shadow-xs md:block"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-border-green px-4 py-3">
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

        <ResultCount count={data.length} label="Kegiatan" />
      </div>

      {/* Reusable DataTable */}
      <DataTable
        columns={columns}
        data={data}
        keyExtractor={(item) => item.id}
        caption="Daftar kegiatan beserta jadwal, lokasi, status, dan aksi"
        emptyState={
          <EmptyState
            title="Belum ada kegiatan"
            description="Data kegiatan akan ditampilkan di sini."
          />
        }
        className="rounded-none! border-0! shadow-none!"
        tableClassName="!min-w-245 table-fixed"
      />
    </section>
  );
}
