"use client";

import { useEffect, useMemo, useState } from "react";

import type { MonitoringPeserta } from "../../../backend/presensi/types";

import {
  DataTable,
  type DataTableColumn,
  IconButton,
  JamaahIcon,
  DetailIcon,
  EditIcon,
  Pagination,
} from "../../common";

import MonitoringFilters from "./MonitoringFilters";
import MonitoringStatusBadge from "./MonitoringStatusBadge";

type Props = {
  peserta: MonitoringPeserta[];
  onDetail: (peserta: MonitoringPeserta) => void;
  onEdit: (peserta: MonitoringPeserta) => void;
};

const PER_PAGE_OPTIONS = [10, 25, 50, 100];

const STATUS_OPTIONS = [
  "Hadir",
  "Terlambat",
  "Izin",
  "Sakit",
  "Alpa",
  "Belum Hadir",
];

function normalizeStatus(status: string | null | undefined) {
  if (!status) return "Belum Hadir";

  const normalized = status
    .trim()
    .toLocaleLowerCase("id-ID")
    .replaceAll("_", " ");

  if (normalized === "belum hadir") return "Belum Hadir";

  return normalized.charAt(0).toLocaleUpperCase("id-ID") + normalized.slice(1);
}

function uniqueSorted(values: (string | null | undefined)[]) {
  return Array.from(
    new Set(
      values
        .map((value) => value?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  ).sort((a, b) => a.localeCompare(b, "id", { numeric: true }));
}

function EmptyMonitoringState() {
  return (
    <div className="px-3 py-8 text-center">
      <p className="text-ui-sm font-semibold text-primary-text">
        Tidak ada peserta
      </p>
      <p className="mt-1 text-ui-xs text-secondary-text">
        Tidak ada data yang cocok dengan pencarian atau filter.
      </p>
    </div>
  );
}

export default function ScannerMonitoringTable({
  peserta,
  onDetail,
  onEdit,
}: Props) {
  const [search, setSearch] = useState("");

  const [selectedDesa, setSelectedDesa] = useState<string[]>([]);
  const [selectedKelompok, setSelectedKelompok] = useState<string[]>([]);
  const [selectedKelas, setSelectedKelas] = useState<string[]>([]);
  const [selectedJenjang, setSelectedJenjang] = useState<string[]>([]);
  const [selectedAsalPeserta, setSelectedAsalPeserta] = useState<string[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<string[]>([]);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // =========================================================
  // FILTER OPTIONS
  // =========================================================

  const desaOptions = useMemo(
    () => uniqueSorted(peserta.map((item) => item.desa)),
    [peserta],
  );

  const kelompokOptions = useMemo(() => {
    const filtered =
      selectedDesa.length > 0
        ? peserta.filter(
            (item) => item.desa && selectedDesa.includes(item.desa),
          )
        : peserta;

    return uniqueSorted(filtered.map((item) => item.kelompok));
  }, [peserta, selectedDesa]);

  const kelasOptions = useMemo(
    () => uniqueSorted(peserta.map((item) => item.kelas)),
    [peserta],
  );

  const jenjangOptions = useMemo(
    () => uniqueSorted(peserta.map((item) => item.jenjang)),
    [peserta],
  );

  const asalPesertaOptions = useMemo(
    () => uniqueSorted(peserta.map((item) => item.asal_peserta || "Umum")),
    [peserta],
  );

  // =========================================================
  // FILTER DATA
  // =========================================================

  const filteredPeserta = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase("id-ID");

    return peserta.filter((item) => {
      const matchSearch =
        !keyword || item.nama.toLocaleLowerCase("id-ID").includes(keyword);

      const matchDesa =
        selectedDesa.length === 0 ||
        (!!item.desa && selectedDesa.includes(item.desa));

      const matchKelompok =
        selectedKelompok.length === 0 ||
        (!!item.kelompok && selectedKelompok.includes(item.kelompok));

      const matchKelas =
        selectedKelas.length === 0 ||
        (!!item.kelas && selectedKelas.includes(item.kelas));

      const matchJenjang =
        selectedJenjang.length === 0 ||
        (!!item.jenjang && selectedJenjang.includes(item.jenjang));

      const asal = item.asal_peserta || "Umum";

      const matchAsal =
        selectedAsalPeserta.length === 0 || selectedAsalPeserta.includes(asal);

      const matchStatus =
        selectedStatus.length === 0 ||
        selectedStatus.includes(normalizeStatus(item.status));

      return (
        matchSearch &&
        matchDesa &&
        matchKelompok &&
        matchKelas &&
        matchJenjang &&
        matchAsal &&
        matchStatus
      );
    });
  }, [
    peserta,
    search,
    selectedDesa,
    selectedKelompok,
    selectedKelas,
    selectedJenjang,
    selectedAsalPeserta,
    selectedStatus,
  ]);

  // =========================================================
  // FILTER HANDLERS
  // =========================================================

  function handleDesaChange(values: string[]) {
    setSelectedDesa(values);

    const availableKelompok = uniqueSorted(
      (values.length > 0
        ? peserta.filter((item) => item.desa && values.includes(item.desa))
        : peserta
      ).map((item) => item.kelompok),
    );

    setSelectedKelompok((current) =>
      current.filter((kelompok) => availableKelompok.includes(kelompok)),
    );
  }

  function handleReset() {
    setSearch("");
    setSelectedDesa([]);
    setSelectedKelompok([]);
    setSelectedKelas([]);
    setSelectedJenjang([]);
    setSelectedAsalPeserta([]);
    setSelectedStatus([]);
    setCurrentPage(1);
  }

  // =========================================================
  // PAGINATION
  // =========================================================

  useEffect(() => {
    setCurrentPage(1);
  }, [
    search,
    selectedDesa,
    selectedKelompok,
    selectedKelas,
    selectedJenjang,
    selectedAsalPeserta,
    selectedStatus,
    itemsPerPage,
  ]);

  const totalPages = Math.ceil(filteredPeserta.length / itemsPerPage);

  useEffect(() => {
    if (totalPages === 0) {
      setCurrentPage(1);
    } else if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const startIndex = (currentPage - 1) * itemsPerPage;

  const paginatedPeserta = filteredPeserta.slice(
    startIndex,
    startIndex + itemsPerPage,
  );

  function goToPage(page: number) {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
  }

  // =========================================================
  // TABLE COLUMNS
  // =========================================================

  const columns: DataTableColumn<MonitoringPeserta>[] = [
    {
      key: "nama",
      header: "Nama",
      headerClassName: "min-w-0 text-left",
      className: "min-w-0 text-left align-middle",
      cell: (item) => (
        <div className="min-w-0">
          <p className="wrap-break-word text-ui-sm font-semibold leading-4 text-primary-text">
            {item.nama}
          </p>

          {item.kategori === "panitia" && (
            <span className="mt-0.5 inline-block text-ui-xs font-medium text-primary-green">
              Panitia
            </span>
          )}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      headerClassName: "w-[35%] text-center",
      className: "text-center align-middle",
      cell: (item) => <MonitoringStatusBadge status={item.status} />,
    },
    {
      key: "aksi",
      header: "Aksi",
      headerClassName: "w-[25%] text-center",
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

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <section
      aria-label="Monitoring peserta scanner"
      className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-border-green bg-card-bg"
    >
      {/* Header tetap */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border-green px-3 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-light-green text-primary-green">
            <JamaahIcon className="h-3.5 w-3.5" />
          </span>

          <div className="min-w-0">
            <h2 className="truncate text-ui-sm font-bold text-primary-text">
              Monitoring
            </h2>

            <p className="text-ui-xs text-secondary-text">
              {filteredPeserta.length} dari {peserta.length} peserta
            </p>
          </div>
        </div>

        <span
          className="h-2 w-2 shrink-0 rounded-full bg-primary-green"
          aria-label="Monitoring aktif"
        />
      </div>

      {/* Filter tetap */}
      <div className="shrink-0 border-b border-border-green p-2">
        <MonitoringFilters
          search={search}
          onSearchChange={setSearch}
          selectedDesa={selectedDesa}
          onDesaChange={handleDesaChange}
          desaOptions={desaOptions}
          selectedKelompok={selectedKelompok}
          onKelompokChange={setSelectedKelompok}
          kelompokOptions={kelompokOptions}
          selectedKelas={selectedKelas}
          onKelasChange={setSelectedKelas}
          kelasOptions={kelasOptions}
          selectedJenjang={selectedJenjang}
          onJenjangChange={setSelectedJenjang}
          jenjangOptions={jenjangOptions}
          selectedAsalPeserta={selectedAsalPeserta}
          onAsalPesertaChange={setSelectedAsalPeserta}
          asalPesertaOptions={asalPesertaOptions}
          selectedStatus={selectedStatus}
          onStatusChange={setSelectedStatus}
          statusOptions={STATUS_OPTIONS}
          onReset={handleReset}
        />
      </div>

      {/* Hanya area tabel yang dapat di-scroll */}
      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain">
        <DataTable<MonitoringPeserta>
          columns={columns}
          data={paginatedPeserta}
          keyExtractor={(item) => item.mudamudi_id}
          emptyState={<EmptyMonitoringState />}
          caption="Monitoring presensi pada halaman scanner"
          className="rounded-none border-0 shadow-none"
        />
      </div>

      {/* Pagination tetap terlihat */}
      <footer className="shrink-0 border-t border-border-green bg-main-bg/50 px-2 py-2">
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
