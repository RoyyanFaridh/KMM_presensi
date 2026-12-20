
"use client";

import type { ReactNode } from "react";
import type { Mudamudi, SortKey } from "../../backend/mudamudi/types";

import {
  toTitleCase,
  getInitials,
  getAvatarColor,
} from "../../backend/mudamudi/format";

import {
  DataTable,
  type DataTableColumn,
  Badge,
  Button,
  IconButton,
  JamaahIcon,
  SortIcon,
  DetailIcon,
  EditIcon,
  DeleteIcon,
  QRCodeIcon,
  EmptyState,
} from "../common";

type Props = {
  data: Mudamudi[];
  startIndex: number;
  sortIndicator: (key: SortKey) => string;
  toggleSort: (key: SortKey) => void;
  onDetail: (s: Mudamudi) => void;
  onEdit: (s: Mudamudi) => void;
  onDelete: (s: Mudamudi) => void;
  onShowQR: (s: Mudamudi) => void;
};

function SortableHeader({
  label,
  sortKey,
  sortIndicator,
  toggleSort,
}: {
  label: string;
  sortKey: SortKey;
  sortIndicator: (key: SortKey) => string;
  toggleSort: (key: SortKey) => void;
}) {
  const indicator = sortIndicator(sortKey);

  const direction =
    indicator.trim() === "▲"
      ? "asc"
      : indicator.trim() === "▼"
        ? "desc"
        : "none";

  return (
    <button
      type="button"
      onClick={() => toggleSort(sortKey)}
      aria-label={`Urutkan berdasarkan ${label}`}
      aria-pressed={Boolean(indicator)}
      className={[
        "group inline-flex min-h-7 items-center justify-center gap-1.5 rounded-md",
        "transition-colors hover:text-primary-green",
        "focus-visible:outline-none focus-visible:ring-2",
        "focus-visible:ring-primary-green focus-visible:ring-offset-2",
        indicator ? "font-bold text-primary-green" : "",
      ].join(" ")}
    >
      <span>{label}</span>

      <span
        aria-hidden="true"
        className={[
          "inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded",
          "transition-colors",
          indicator
            ? "bg-light-green text-primary-green"
            : "text-gray-400 group-hover:bg-gray-200/70 group-hover:text-gray-600",
        ].join(" ")}
      >
        <SortIcon direction={direction} className="h-3 w-3" />
      </span>
    </button>
  );
}

function RowNumber({ value }: { value: number }) {
  return (
    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-gray-100 px-1 text-ui-sm font-normal tabular-nums text-gray-500 transition-colors group-hover:bg-light-green group-hover:text-primary-green">
      {value}
    </span>
  );
}

function EmptyPondokState() {
  return (
    <EmptyState
      title="Tidak ada data Pondok"
      description="Belum ada data anggota Pondok yang cocok dengan filter atau pencarian saat ini."
    />
  );
}

export default function PondokDesktopTable({
  data,
  startIndex,
  sortIndicator,
  toggleSort,
  onDetail,
  onEdit,
  onDelete,
  onShowQR,
}: Props) {
  const columns: DataTableColumn<Mudamudi>[] = [
    {
      key: "nomor",
      header: "No.",
      headerClassName: "w-12 text-center",
      className: "w-12 text-center align-middle",
      cell: (_, index) => (
        <RowNumber value={startIndex + index + 1} />
      ),
    },
    {
      key: "nama",
      header: (
        <SortableHeader
          label="Nama"
          sortKey="nama"
          sortIndicator={sortIndicator}
          toggleSort={toggleSort}
        />
      ),
      headerClassName: "w-[24%] text-center",
      className: "text-left align-middle",
      cell: (s) => {
        const avatarColor = getAvatarColor(s.nama);

        return (
          <div className="flex items-center justify-start gap-2.5">
            <div
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ui-sm font-bold text-white ring-2 ${avatarColor.ring}`}
              style={{ backgroundColor: avatarColor.bg }}
            >
              {getInitials(s.nama)}
            </div>

            <span className="wrap-break-word text-left text-ui-lg font-medium leading-relaxed text-primary-text transition-colors group-hover:text-primary-green">
              {toTitleCase(s.nama)}
            </span>
          </div>
        );
      },
    },
    {
      key: "jenis_kelamin",
      header: (
        <SortableHeader
          label="JK"
          sortKey="jenis_kelamin"
          sortIndicator={sortIndicator}
          toggleSort={toggleSort}
        />
      ),
      headerClassName: "w-[8%] text-center",
      className:
        "text-center align-middle text-ui-lg font-normal text-secondary-text",
      cell: (s) =>
        s.jenis_kelamin === "Laki-laki"
          ? "L"
          : s.jenis_kelamin === "Perempuan"
            ? "P"
            : "-",
    },
    {
      key: "tahun_lahir",
      header: (
        <SortableHeader
          label="Tahun Lahir"
          sortKey="tahun_lahir"
          sortIndicator={sortIndicator}
          toggleSort={toggleSort}
        />
      ),
      headerClassName: "w-[12%] text-center",
      className:
        "text-center align-middle text-ui-lg font-normal text-secondary-text",
      cell: (s) => s.tahun_lahir || "-",
    },
    {
      key: "no_hp",
      header: (
        <SortableHeader
          label="No. HP"
          sortKey="no_hp"
          sortIndicator={sortIndicator}
          toggleSort={toggleSort}
        />
      ),
      headerClassName: "w-[14%] text-center",
      className:
        "text-center align-middle text-ui-base font-normal text-secondary-text",
      cell: (s) => s.no_hp || "-",
    },
    {
      key: "pekerjaan",
      header: (
        <SortableHeader
          label="Pekerjaan"
          sortKey="pekerjaan"
          sortIndicator={sortIndicator}
          toggleSort={toggleSort}
        />
      ),
      headerClassName: "w-[14%] text-center",
      className:
        "text-center align-middle text-ui-base font-normal text-secondary-text",
      cell: (s) => s.pekerjaan || "-",
    },
    {
      key: "kelas",
      header: (
        <SortableHeader
          label="Kelas"
          sortKey="kelas"
          sortIndicator={sortIndicator}
          toggleSort={toggleSort}
        />
      ),
      headerClassName: "w-[12%] text-center",
      className: "text-center align-middle",
      cell: (s) => (
        <Badge variant="neutral" size="md">
          {s.kelas || "-"}
        </Badge>
      ),
    },
    {
      key: "aksi",
      header: "Aksi",
      headerClassName: "w-[16%] text-center",
      className: "text-center align-middle",
      cell: (s) => (
        <div className="flex items-center justify-center gap-1">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            leftIcon={<QRCodeIcon className="h-3.5 w-3.5" />}
            onClick={() => onShowQR(s)}
            aria-label={`Tampilkan QR ${s.nama}`}
          >
            QR
          </Button>

          <span
            aria-hidden="true"
            className="mx-0.5 h-5 w-px shrink-0 bg-border-green"
          />

          <IconButton
            label={`Detail ${s.nama}`}
            onClick={() => onDetail(s)}
            size="sm"
          >
            <DetailIcon className="h-3.5 w-3.5" />
          </IconButton>

          <IconButton
            label={`Edit ${s.nama}`}
            onClick={() => onEdit(s)}
            size="sm"
          >
            <EditIcon className="h-3.5 w-3.5" />
          </IconButton>

          <IconButton
            label={`Hapus ${s.nama}`}
            onClick={() => onDelete(s)}
            variant="danger"
            size="sm"
          >
            <DeleteIcon className="h-3.5 w-3.5" />
          </IconButton>
        </div>
      ),
    },
  ];

  const emptyState: ReactNode = <EmptyPondokState />;

  return (
    <section
      aria-label="Daftar Anggota Pondok"
      className="hidden overflow-hidden rounded-2xl border border-border-green bg-card-bg shadow-xs md:block"
    >
      {/* Header tabel */}
      <div className="flex items-center justify-between gap-3 border-b border-border-green px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border-green bg-light-green text-primary-green">
            <JamaahIcon className="h-4 w-4" />
          </div>

          <div className="min-w-0">
            <h2 className="text-ui-lg font-bold tracking-tight text-primary-text">
              Daftar Anggota Pondok
            </h2>

            <p className="mt-0.5 text-ui-base leading-3.5 text-secondary-text">
              Data anggota dan informasi pribadi Pondok
            </p>
          </div>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border-green bg-main-bg px-2.5 py-1 text-ui-base font-medium text-primary-text">
          <span className="h-1.5 w-1.5 rounded-full bg-primary-green" />
          {data.length} Anggota
        </span>
      </div>

      <DataTable<Mudamudi>
        columns={columns}
        data={data}
        keyExtractor={(s) => s.id}
        emptyState={emptyState}
        caption="Daftar anggota Pondok"
        className="rounded-none border-0 shadow-none"
      />

      {/* Footer tabel */}
      {data.length > 0 && (
        <footer className="flex min-h-10 items-center justify-center gap-3 border-t border-border-green bg-main-bg px-4 py-2.5">
          <p className="text-center text-ui-base text-secondary-text">
            Menampilkan{" "}
            <span className="font-semibold tabular-nums text-primary-text">
              {data.length}
            </span>{" "}
            anggota
          </p>

          <p className="inline-flex items-center justify-center gap-1.5 text-center text-ui-sm text-gray-400">
            <span aria-hidden="true" className="text-base leading-none">
              +
            </span>
            Klik judul kolom untuk mengurutkan
          </p>
        </footer>
      )}
    </section>
  );
}
