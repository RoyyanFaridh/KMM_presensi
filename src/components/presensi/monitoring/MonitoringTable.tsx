"use client";

import { useEffect, useState } from "react";

import type { MonitoringPeserta } from "../../../backend/presensi/types";

import {
  DataTable,
  type DataTableColumn,
  Button,
  IconButton,
  Badge,
  JamaahIcon,
  DetailIcon,
  EditIcon,
  ClockIcon,
  EmptyState,
  Pagination,
} from "../../common";

import MonitoringStatusBadge from "./MonitoringStatusBadge";

type Props = {
  peserta: MonitoringPeserta[];
  onDetail: (peserta: MonitoringPeserta) => void;
  onEdit: (peserta: MonitoringPeserta) => void;
};

const PER_PAGE_OPTIONS = [10, 25, 50, 100];

function getInitials(nama: string) {
  return nama
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toLocaleUpperCase("id"))
    .join("");
}

function getAvatarColor(nama: string) {
  const colors = [
    { bg: "#287A50", ring: "ring-[#287A50]/20" },
    { bg: "#397A91", ring: "ring-[#397A91]/20" },
    { bg: "#92713C", ring: "ring-[#92713C]/20" },
    { bg: "#79639B", ring: "ring-[#79639B]/20" },
    { bg: "#A45D68", ring: "ring-[#A45D68]/20" },
  ];

  const hash = Array.from(nama).reduce(
    (total, char) => total + char.charCodeAt(0),
    0,
  );

  return colors[hash % colors.length];
}

function formatWaktuCheckin(waktu: string | null) {
  if (!waktu) return "-";

  const date = new Date(waktu);

  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

function getMetodeLabel(metode: string | null) {
  switch (metode) {
    case "qr":
      return "QR Code";
    case "manual":
      return "Manual";
    case "otomatis":
      return "Otomatis";
    default:
      return "-";
  }
}

function getMetodeVariant(
  metode: string | null,
): "success" | "info" | "neutral" {
  switch (metode) {
    case "qr":
      return "success";
    case "otomatis":
      return "info";
    default:
      return "neutral";
  }
}

function MethodBadge({ metode }: { metode: string | null }) {
  return (
    <Badge variant={getMetodeVariant(metode)} size="sm">
      {getMetodeLabel(metode)}
    </Badge>
  );
}

function TimeLabel({ waktu }: { waktu: string | null }) {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap text-ui-sm tabular-nums text-secondary-text">
      <ClockIcon className="h-3.5 w-3.5 shrink-0 text-secondary-text" />
      {formatWaktuCheckin(waktu)}
    </span>
  );
}

function RowNumber({ value }: { value: number }) {
  return (
    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-gray-100 px-1 text-ui-sm font-normal tabular-nums text-gray-500 transition-colors group-hover:bg-light-green group-hover:text-primary-green">
      {value}
    </span>
  );
}

function DetailItem({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-lg bg-main-bg px-2.5 py-1.5">
      <p className="mb-0.5 text-ui-xs font-semibold uppercase tracking-wider text-secondary-text">
        {label}
      </p>

      <div className="min-w-0 text-ui-sm font-semibold leading-4 text-primary-text">
        {children}
      </div>
    </div>
  );
}

function EmptyMonitoringState() {
  return (
    <EmptyState
      title="Tidak ada data peserta"
      description="Belum ada peserta yang cocok dengan filter atau pencarian saat ini."
    />
  );
}

function EmptyMobileList() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border-green bg-card-bg px-5 py-7 text-center shadow-xs md:hidden">
      <div className="mx-auto flex max-w-sm flex-col items-center">
        <span className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-xl bg-light-green text-primary-green">
          <JamaahIcon className="h-4 w-4" />
        </span>

        <p className="text-ui-lg font-bold text-primary-text">
          Tidak ada data peserta
        </p>

        <p className="mt-1 text-ui-sm leading-4 text-secondary-text">
          Belum ada peserta yang cocok dengan filter atau pencarian saat ini.
        </p>
      </div>
    </div>
  );
}

function MobileList({
  data,
  startIndex,
  onDetail,
  onEdit,
}: {
  data: MonitoringPeserta[];
  startIndex: number;
  onDetail: (peserta: MonitoringPeserta) => void;
  onEdit: (peserta: MonitoringPeserta) => void;
}) {
  if (data.length === 0) {
    return <EmptyMobileList />;
  }

  return (
    <div className="md:hidden">
      <ul aria-label="Daftar peserta monitoring" className="space-y-2">
        {data.map((item, index) => {
          const avatarColor = getAvatarColor(item.nama);

          return (
            <li
              key={item.mudamudi_id}
              className="overflow-hidden rounded-xl border border-border-green bg-card-bg shadow-xs transition-shadow hover:shadow-sm motion-reduce:transition-none"
            >
              {/* Identitas peserta */}
              <div className="p-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-ui-base font-bold text-white ring-2 ${avatarColor.ring}`}
                    style={{ backgroundColor: avatarColor.bg }}
                    aria-hidden="true"
                  >
                    {getInitials(item.nama) || "?"}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="mb-0.5 flex items-center gap-1.5">
                      <span className="text-ui-xs font-semibold uppercase tracking-wider text-primary-green">
                        Peserta
                      </span>

                      <span className="text-ui-xs text-secondary-text">
                        #{String(startIndex + index + 1).padStart(2, "0")}
                      </span>
                    </div>

                    <h3 className="wrap-break-word text-ui-lg font-bold leading-5 text-primary-text">
                      {item.nama}
                    </h3>
                  </div>

                  <div className="flex max-w-[42%] shrink-0 flex-col items-end gap-1">
                    <MonitoringStatusBadge status={item.status} />

                    <Badge
                      variant={
                        item.asal_peserta === "Pondok" ? "success" : "neutral"
                      }
                      size="sm"
                    >
                      {item.asal_peserta || "Umum"}
                    </Badge>
                  </div>
                </div>

                {/* Informasi peserta */}
                <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                  <DetailItem label="Desa">
                    <span className="block truncate">{item.desa || "-"}</span>
                  </DetailItem>

                  <DetailItem label="Kelompok">
                    <span className="block truncate">
                      {item.kelompok || "-"}
                    </span>
                  </DetailItem>

                  <DetailItem label="Jenjang">
                    <span className="block truncate">
                      {item.jenjang || "-"}
                    </span>
                  </DetailItem>

                  <DetailItem label="Kelas">
                    <span className="block truncate">{item.kelas || "-"}</span>
                  </DetailItem>
                </div>

                {/* Informasi check-in */}
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <MethodBadge metode={item.metode} />
                  <TimeLabel waktu={item.waktu_checkin} />
                </div>
              </div>

              {/* Aksi */}
              <div className="flex items-center gap-1.5 border-t border-border-green bg-main-bg/70 px-3 py-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="h-8! min-w-0 flex-1 rounded-lg! text-ui-sm!"
                  leftIcon={<DetailIcon className="h-3.5 w-3.5" />}
                  onClick={() => onDetail(item)}
                  aria-label={`Lihat detail ${item.nama}`}
                >
                  Detail
                </Button>

                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  className="h-8! min-w-0 flex-1 rounded-lg! text-ui-sm!"
                  leftIcon={<EditIcon className="h-3.5 w-3.5" />}
                  onClick={() => onEdit(item)}
                  aria-label={`Edit presensi ${item.nama}`}
                >
                  Edit Status
                </Button>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-2.5 text-center text-ui-sm text-secondary-text">
        Menampilkan{" "}
        <span className="font-semibold tabular-nums text-primary-text">
          {data.length}
        </span>{" "}
        peserta
      </p>
    </div>
  );
}

export default function MonitoringTable({ peserta, onDetail, onEdit }: Props) {
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);

  const totalPages = Math.ceil(peserta.length / itemsPerPage);

  useEffect(() => {
    if (totalPages === 0) {
      setCurrentPage(1);
      return;
    }

    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  useEffect(() => {
    setCurrentPage(1);
  }, [peserta]);

  useEffect(() => {
    setCurrentPage(1);
  }, [itemsPerPage]);

  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;

  const paginatedPeserta = peserta.slice(startIndex, endIndex);

  function goToPage(page: number) {
    if (page < 1 || page > totalPages) return;

    setCurrentPage(page);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  const columns: DataTableColumn<MonitoringPeserta>[] = [
    {
      key: "nomor",
      header: "No.",
      headerClassName: "w-12 text-center",
      className: "w-12 text-center align-middle",
      cell: (_, index) => <RowNumber value={startIndex + index + 1} />,
    },
    {
      key: "nama",
      header: "Nama Peserta",
      headerClassName: "w-[22%] text-center",
      className: "text-left align-middle",
      cell: (item) => {
        const avatarColor = getAvatarColor(item.nama);

        return (
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ui-sm font-bold text-white ring-2 ${avatarColor.ring}`}
              style={{ backgroundColor: avatarColor.bg }}
              aria-hidden="true"
            >
              {getInitials(item.nama) || "?"}
            </div>

            <span className="wrap-break-word text-ui-lg font-semibold leading-5 text-primary-text">
              {item.nama}
            </span>
          </div>
        );
      },
    },
    {
      key: "desa",
      header: "Desa",
      headerClassName: "w-[11%] text-center",
      className: "text-center align-middle text-ui-lg",
      cell: (item) => item.desa || "-",
    },
    {
      key: "kelompok",
      header: "Kelompok",
      headerClassName: "w-[12%] text-center",
      className: "text-center align-middle text-ui-lg",
      cell: (item) => item.kelompok || "-",
    },
    {
      key: "jenjang",
      header: "Jenjang",
      headerClassName: "w-[10%] text-center",
      className: "text-center align-middle",
      cell: (item) => (
        <Badge variant="neutral" size="sm">
          {item.jenjang || "-"}
        </Badge>
      ),
    },
    {
      key: "kelas",
      header: "Kelas",
      headerClassName: "w-[8%] text-center",
      className: "text-center align-middle text-ui-lg",
      cell: (item) => item.kelas || "-",
    },
    {
      key: "asal_peserta",
      header: "Asal",
      headerClassName: "w-[10%] text-center",
      className: "text-center align-middle",
      cell: (item) => (
        <Badge
          variant={item.asal_peserta === "Pondok" ? "success" : "neutral"}
          size="sm"
        >
          {item.asal_peserta || "Umum"}
        </Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      headerClassName: "w-[12%] text-center",
      className: "text-center align-middle",
      cell: (item) => <MonitoringStatusBadge status={item.status} />,
    },
    {
      key: "metode",
      header: "Metode",
      headerClassName: "w-[9%] text-center",
      className: "text-center align-middle",
      cell: (item) => <MethodBadge metode={item.metode} />,
    },
    {
      key: "waktu",
      header: "Waktu",
      headerClassName: "w-[8%] text-center",
      className: "text-center align-middle",
      cell: (item) => <TimeLabel waktu={item.waktu_checkin} />,
    },
    {
      key: "aksi",
      header: "Aksi",
      headerClassName: "w-[9%] text-center",
      className: "text-center align-middle",
      cell: (item) => (
        <div className="flex items-center justify-center gap-1">
          <IconButton
            label={`Detail ${item.nama}`}
            onClick={() => onDetail(item)}
            size="sm"
          >
            <DetailIcon className="h-3.5 w-3.5" />
          </IconButton>

          <IconButton
            label={`Edit status ${item.nama}`}
            onClick={() => onEdit(item)}
            size="sm"
            variant="primary"
          >
            <EditIcon className="h-3.5 w-3.5" />
          </IconButton>
        </div>
      ),
    },
  ];

  return (
    <section aria-label="Daftar peserta monitoring" className="min-w-0">
      {/* Header tabel */}
      <div className="flex items-center justify-between gap-3 border-b border-border-green px-3 py-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border-green bg-light-green text-primary-green">
            <JamaahIcon className="h-4 w-4" />
          </div>

          <div className="min-w-0">
            <h2 className="text-ui-lg font-bold tracking-tight text-primary-text">
              Daftar Peserta Monitoring
            </h2>

            <p className="mt-0.5 text-ui-sm leading-4 text-secondary-text">
              Data peserta dan informasi presensi kegiatan
            </p>
          </div>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border-green bg-main-bg px-2.5 py-1 text-ui-sm font-medium text-primary-text">
          <span className="h-1.5 w-1.5 rounded-full bg-primary-green" />
          {peserta.length} Peserta
        </span>
      </div>

      {/* Desktop table */}
      <div className="hidden min-w-0 md:block">
        <DataTable<MonitoringPeserta>
          columns={columns}
          data={paginatedPeserta}
          keyExtractor={(item) => item.mudamudi_id}
          emptyState={<EmptyMonitoringState />}
          caption="Daftar peserta monitoring presensi"
          className="rounded-none border-0 shadow-none"
        />
      </div>

      {/* Mobile list */}
      <div className="p-3 md:hidden">
        <MobileList
          data={paginatedPeserta}
          startIndex={startIndex}
          onDetail={onDetail}
          onEdit={onEdit}
        />
      </div>

      {/* Footer dan pagination */}
      <footer className="border-t border-border-green bg-main-bg/50 px-3 py-3 sm:px-4">
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          itemsPerPage={itemsPerPage}
          perPageOptions={PER_PAGE_OPTIONS}
          onItemsPerPageChange={setItemsPerPage}
          onGoToPage={goToPage}
        />
      </footer>
    </section>
  );
}
