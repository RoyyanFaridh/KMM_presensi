"use client";

import type {
  PresensiStatus,
  RekapitulasiStatus,
  RekapitulasiKegiatan,
  RekapitulasiKehadiran,
  RekapitulasiMudaMudi,
} from "../../../backend/presensi/types";

import { formatRentangTanggal } from "../../../backend/kegiatan/format";

import {
  Pagination,
  EmptyState,
  LoadingState,
  Card,
  TableIcon,
} from "../../common";

import RekapitulasiLegend from "./RekapitulasiLegend";

type RekapStatus = RekapitulasiStatus | "belum_hadir";

type Props = {
  loading: boolean;
  mudaMudi: RekapitulasiMudaMudi[];
  kegiatan: RekapitulasiKegiatan[];
  kehadiran: RekapitulasiKehadiran[];
  currentPage: number;
  totalPages: number;
  itemsPerPage: number;
  totalItems: number;
  onItemsPerPageChange: (value: number) => void;
  onGoToPage: (page: number) => void;
};

type StatusStyle = {
  className: string;
  label: string;
};

type SummaryColumn = {
  key: "hadir" | "terlambat" | "izin" | "sakit" | "alpa" | "belumHadir";
  label: string;
  title: string;
  textClassName: string;
  headerClassName: string;
};

const PER_PAGE_OPTIONS = [10, 25, 50, 100];

const PARTICIPANT_COLUMN_WIDTH = 256;
const SUMMARY_COLUMN_WIDTH = 40;
const ACTIVITY_MIN_WIDTH = 144;

const STATUS_STYLES: Record<RekapitulasiStatus, StatusStyle> = {
  hadir: {
    className: "bg-status-success text-status-success",
    label: "Hadir",
  },
  terlambat: {
    className: "bg-status-info text-status-info",
    label: "Terlambat",
  },
  izin: {
    className: "bg-status-warning text-status-warning",
    label: "Izin",
  },
  sakit: {
    className: "bg-status-info text-status-info",
    label: "Sakit",
  },
  alpa: {
    className: "bg-status-danger text-status-danger",
    label: "Alpa",
  },
  tidak_berlaku: {
    className: "bg-border-green text-secondary-text",
    label: "Tidak Berlaku",
  },
};

const SUMMARY_COLUMNS: readonly SummaryColumn[] = [
  {
    key: "hadir",
    label: "H",
    title: "Hadir",
    textClassName: "text-status-success",
    headerClassName: "text-status-success",
  },
  {
    key: "terlambat",
    label: "T",
    title: "Terlambat",
    textClassName: "text-status-info",
    headerClassName: "text-status-info",
  },
  {
    key: "izin",
    label: "I",
    title: "Izin",
    textClassName: "text-status-warning",
    headerClassName: "text-status-warning",
  },
  {
    key: "sakit",
    label: "S",
    title: "Sakit",
    textClassName: "text-status-info",
    headerClassName: "text-status-info",
  },
  {
    key: "alpa",
    label: "A",
    title: "Alpa",
    textClassName: "text-status-danger",
    headerClassName: "text-status-danger",
  },
  {
    key: "belumHadir",
    label: "BH",
    title: "Belum Hadir",
    textClassName: "text-secondary-text",
    headerClassName: "text-secondary-text",
  },
];

function isKegiatanSelesai(kegiatan: RekapitulasiKegiatan): boolean {
  const { tanggal_selesai, jam_selesai } = kegiatan;

  if (!tanggal_selesai || !jam_selesai) {
    return false;
  }

  const tanggalValid = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tanggal_selesai);
  const jamValid = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(jam_selesai);

  if (!tanggalValid || !jamValid) {
    return false;
  }

  const tahun = Number(tanggalValid[1]);
  const bulan = Number(tanggalValid[2]);
  const hari = Number(tanggalValid[3]);

  const jam = Number(jamValid[1]);
  const menit = Number(jamValid[2]);
  const detik = Number(jamValid[3] ?? "0");

  const tanggalPemeriksaan = new Date(tahun, bulan - 1, hari);

  const tanggalBenar =
    tanggalPemeriksaan.getFullYear() === tahun &&
    tanggalPemeriksaan.getMonth() === bulan - 1 &&
    tanggalPemeriksaan.getDate() === hari;

  const jamBenar =
    jam >= 0 &&
    jam <= 23 &&
    menit >= 0 &&
    menit <= 59 &&
    detik >= 0 &&
    detik <= 59;

  if (!tanggalBenar || !jamBenar) {
    return false;
  }

  const waktuSelesai = new Date(tahun, bulan - 1, hari, jam, menit, detik);

  return Date.now() >= waktuSelesai.getTime();
}

function formatStatusCount(value: number): string {
  return value.toLocaleString("id-ID");
}

function getStatusStyle(status: RekapitulasiStatus): StatusStyle {
  return STATUS_STYLES[status];
}

function getAttendanceKey(mudamudiId: number, kegiatanId: number): string {
  return `${mudamudiId}-${kegiatanId}`;
}

function getRightOffset(index: number): number {
  return (SUMMARY_COLUMNS.length - index - 1) * SUMMARY_COLUMN_WIDTH;
}

function AttendanceIndicator({ status }: { status: RekapStatus }) {
  const belumHadir = status === "belum_hadir";

  const statusStyle = belumHadir ? undefined : getStatusStyle(status);

  const label = belumHadir
    ? "Belum Hadir"
    : (statusStyle?.label ?? "Status tidak diketahui");

  return (
    <span
      className={`mx-auto block h-2.5 w-2.5 rounded-full ring-2 ring-offset-1 ring-offset-card-bg ${
        belumHadir
          ? "border border-secondary-text bg-card-bg ring-border-green"
          : (statusStyle?.className ?? "")
      }`}
      title={label}
      aria-label={label}
    />
  );
}

function ParticipantIdentity({
  item,
  compact = false,
}: {
  item: RekapitulasiMudaMudi;
  compact?: boolean;
}) {
  return (
    <div className="min-w-0">
      <div className="truncate text-ui-lg font-semibold text-primary-text">
        {item.nama}
      </div>

      <div
        className={`mt-1 flex min-w-0 items-center gap-1.5 text-ui-sm text-secondary-text ${
          compact ? "overflow-hidden" : "whitespace-nowrap"
        }`}
      >
        <span className="truncate">{item.desa}</span>
        <span className="shrink-0 text-secondary-text">•</span>
        <span className="truncate">{item.kelompok}</span>
        <span className="shrink-0 text-secondary-text">•</span>
        <span className="truncate">{item.asal_peserta || "Umum"}</span>
      </div>
    </div>
  );
}

export default function RekapitulasiTable({
  loading,
  mudaMudi,
  kegiatan,
  kehadiran,
  currentPage,
  totalPages,
  itemsPerPage,
  totalItems,
  onItemsPerPageChange,
  onGoToPage,
}: Props) {
  const attendanceMap = new Map<string, RekapitulasiStatus>();

  kehadiran.forEach((item) => {
    attendanceMap.set(
      getAttendanceKey(item.mudamudi_id, item.kegiatan_id),
      item.status,
    );
  });

  function getStatus(
    mudamudi: RekapitulasiMudaMudi,
    kegiatanItem: RekapitulasiKegiatan,
  ): RekapStatus {
    const statusPresensi = attendanceMap.get(
      getAttendanceKey(mudamudi.id, kegiatanItem.id),
    );

    if (!statusPresensi) {
      return "tidak_berlaku";
    }

    if (statusPresensi === "alpa" && !isKegiatanSelesai(kegiatanItem)) {
      return "belum_hadir";
    }

    return statusPresensi;
  }

  function getStatusTotals(mudamudi: RekapitulasiMudaMudi) {
    const totals: Record<PresensiStatus, number> = {
      hadir: 0,
      terlambat: 0,
      izin: 0,
      sakit: 0,
      alpa: 0,
    };

    let belumHadir = 0;

    kegiatan.forEach((kegiatanItem) => {
      const status = getStatus(mudamudi, kegiatanItem);

      if (status === "belum_hadir") {
        belumHadir++;
      } else if (status !== "tidak_berlaku") {
        totals[status]++;
      }
    });

    return {
      ...totals,
      belumHadir,
    };
  }

  function goToPage(page: number) {
    if (page < 1 || page > totalPages) {
      return;
    }

    onGoToPage(page);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  const desktopTableMinWidth =
    PARTICIPANT_COLUMN_WIDTH +
    SUMMARY_COLUMNS.length * SUMMARY_COLUMN_WIDTH +
    kegiatan.length * ACTIVITY_MIN_WIDTH;

  if (loading) {
    return (
      <div className="px-5 py-12">
        <LoadingState />
      </div>
    );
  }

  if (mudaMudi.length === 0) {
    return (
      <div className="px-5 py-12">
        <EmptyState
          title="Data Generus tidak ditemukan"
          description="Coba ubah kata kunci atau filter yang digunakan."
        />
      </div>
    );
  }

  if (kegiatan.length === 0) {
    return (
      <div className="px-5 py-12">
        <EmptyState
          title="Tidak ada kegiatan pada filter yang dipilih"
          description="Coba pilih bulan atau kegiatan lainnya."
        />
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Card className="relative z-0 isolate flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border-green px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-light-green bg-light-green text-primary-green">
              <TableIcon className="h-4 w-4" />
            </div>

            <div>
              <h3 className="text-ui-base font-semibold tracking-tight text-primary-text">
                Rekapitulasi Kehadiran
              </h3>

              <p className="text-ui-sm leading-3.5 text-secondary-text">
                Ringkasan kehadiran peserta pada setiap kegiatan
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-border-green bg-main-bg px-2.5 py-1 text-ui-sm font-medium text-secondary-text">
            <span className="h-1.5 w-1.5 rounded-full bg-primary-green" />
            {totalItems.toLocaleString("id-ID")} Peserta
          </span>
        </div>

        <div className="shrink-0 border-b border-border-green bg-main-bg/70 px-4 py-2.5 sm:px-5">
          <RekapitulasiLegend />
        </div>

        <div className="relative z-0 hidden min-h-0 flex-1 overflow-auto lg:block">
          <table
            className="border-separate border-spacing-0 text-ui-lg"
            style={{
              width: `max(100%, ${desktopTableMinWidth}px)`,
              tableLayout: "fixed",
            }}
          >
            <colgroup>
              <col style={{ width: PARTICIPANT_COLUMN_WIDTH }} />

              {kegiatan.map((item) => (
                <col key={item.id} />
              ))}

              {SUMMARY_COLUMNS.map((column) => (
                <col key={column.key} style={{ width: SUMMARY_COLUMN_WIDTH }} />
              ))}
            </colgroup>

            <thead className="sticky top-0 z-10">
              <tr>
                <th className="sticky left-0 z-20 border-b border-r border-border-green bg-main-bg px-4 py-3 text-left text-ui-base font-semibold uppercase tracking-wide text-secondary-text">
                  Generus
                </th>

                {kegiatan.map((item) => (
                  <th
                    key={item.id}
                    className="border-b border-border-green bg-main-bg px-3 py-3 text-center"
                  >
                    <div
                      className="truncate text-ui-lg font-semibold normal-case tracking-normal text-primary-text"
                      title={item.nama}
                    >
                      {item.nama}
                    </div>

                    <div
                      className="mt-1 truncate whitespace-nowrap text-ui-base font-medium text-secondary-text"
                      title={formatRentangTanggal(
                        item.tanggal_mulai,
                        item.tanggal_selesai,
                      )}
                    >
                      {formatRentangTanggal(
                        item.tanggal_mulai,
                        item.tanggal_selesai,
                      )}
                    </div>

                    <div
                      className="mt-0.5 truncate text-ui-sm font-normal text-secondary-text"
                      title={item.lokasi}
                    >
                      {item.lokasi}
                    </div>
                  </th>
                ))}

                {SUMMARY_COLUMNS.map((column, index) => (
                  <th
                    key={column.key}
                    title={column.title}
                    className={`sticky z-20 border-b border-border-green bg-main-bg px-1 py-3 text-center text-ui-base font-semibold ${
                      column.key === "belumHadir" ? "border-l" : ""
                    } ${column.headerClassName}`}
                    style={{
                      right: `${getRightOffset(index)}px`,
                    }}
                  >
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {mudaMudi.map((item) => {
                const totals = getStatusTotals(item);

                return (
                  <tr
                    key={item.id}
                    className="group transition-colors hover:bg-hover-green/30"
                  >
                    <td className="sticky left-0 z-10 border-b border-r border-border-green bg-card-bg px-4 py-2.5 transition-colors group-hover:bg-hover-green/30">
                      <ParticipantIdentity item={item} />
                    </td>

                    {kegiatan.map((kegiatanItem) => {
                      const status = getStatus(item, kegiatanItem);

                      return (
                        <td
                          key={kegiatanItem.id}
                          className="border-b border-border-green px-3 py-2.5 text-center"
                        >
                          {status === "tidak_berlaku" ? (
                            <span
                              className="inline-flex items-center rounded-md bg-main-bg px-2 py-1 text-ui-sm font-medium text-secondary-text"
                              title="Tidak Berlaku"
                              aria-label="Tidak Berlaku"
                            >
                              -
                            </span>
                          ) : (
                            <AttendanceIndicator status={status} />
                          )}
                        </td>
                      );
                    })}

                    {SUMMARY_COLUMNS.map((column, index) => (
                      <td
                        key={column.key}
                        className={`sticky z-10 border-b border-border-green bg-card-bg px-1 py-2.5 text-center transition-colors group-hover:bg-hover-green/30 ${
                          column.key === "belumHadir" ? "border-l" : ""
                        }`}
                        style={{
                          right: `${getRightOffset(index)}px`,
                        }}
                      >
                        <span
                          className={`text-ui-lg font-semibold tabular-nums ${column.textClassName}`}
                          title={`${column.title}: ${totals[column.key]}`}
                        >
                          {formatStatusCount(totals[column.key])}
                        </span>
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="relative z-0 min-h-0 flex-1 overflow-auto lg:hidden">
          <table className="w-full border-separate border-spacing-0 text-ui-lg">
            <thead className="sticky top-0 z-10">
              <tr>
                <th className="min-w-0 border-b border-border-green bg-main-bg px-3 py-3 text-left text-ui-base font-semibold uppercase tracking-wide text-secondary-text">
                  Peserta
                </th>

                {SUMMARY_COLUMNS.map((column) => (
                  <th
                    key={column.key}
                    title={column.title}
                    className={`w-9 border-b border-border-green bg-main-bg px-0.5 py-3 text-center text-ui-base font-semibold ${
                      column.headerClassName
                    } ${column.key === "belumHadir" ? "border-l" : ""}`}
                  >
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {mudaMudi.map((item) => {
                const totals = getStatusTotals(item);

                return (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-main-bg"
                  >
                    <td className="max-w-0 border-b border-border-green px-3 py-3">
                      <ParticipantIdentity item={item} compact />
                    </td>

                    {SUMMARY_COLUMNS.map((column) => (
                      <td
                        key={column.key}
                        className={`w-9 border-b border-border-green px-0.5 py-3 text-center ${
                          column.key === "belumHadir" ? "border-l" : ""
                        }`}
                      >
                        <span
                          className={`text-ui-base font-semibold tabular-nums ${column.textClassName}`}
                        >
                          {formatStatusCount(totals[column.key])}
                        </span>
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div>
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          itemsPerPage={itemsPerPage}
          perPageOptions={PER_PAGE_OPTIONS}
          onItemsPerPageChange={onItemsPerPageChange}
          onGoToPage={goToPage}
        />
      </div>
    </div>
  );
}
