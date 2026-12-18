"use client";

import { useId, useState, useTransition } from "react";

import {
  getMudamudiHistory,
  restoreMudamudiHistory,
  type HistoryRecord,
} from "../../backend/admin/history-actions";

import {
  Button,
  IconButton,
  Badge,
  PageContainer,
  PageHeader,
  SectionHeader,
  Pagination,
  FormInput,
  FormSelect,
  FormDatePicker,
  EmptyState,
  ModalWrapper,
  ConfirmationDialog,
  DetailIcon,
} from "../common";

type Props = {
  initialData: HistoryRecord[];
  initialTotal: number;
};

type Filters = {
  operation: string;
  dateFrom: string;
  dateTo: string;
  actorEmail: string;
};

const PER_PAGE_OPTIONS = [10, 20, 50] as const;
type PageSize = (typeof PER_PAGE_OPTIONS)[number];

const EMPTY_FILTERS: Filters = {
  operation: "",
  dateFrom: "",
  dateTo: "",
  actorEmail: "",
};

const OPERATION_LABELS: Record<string, string> = {
  INSERT: "Tambah",
  UPDATE: "Ubah",
  DELETE: "Hapus",
  TRUNCATE: "Hapus Seluruh",
  TRUNCATE_EVENT: "TRUNCATE",
  RESTORE: "Dipulihkan",
};

const OPERATION_OPTIONS = [
  { value: "", label: "Semua Aktivitas" },
  { value: "INSERT", label: "Tambah Data" },
  { value: "UPDATE", label: "Ubah Data" },
  { value: "DELETE", label: "Hapus Data" },
  { value: "RESTORE", label: "Pemulihan Data" },
  { value: "TRUNCATE", label: "Hapus Seluruh Data" },
  { value: "TRUNCATE_EVENT", label: "Aktivitas TRUNCATE" },
];

const HEADER_CELL =
  "px-3.5 py-3 text-center text-ui-base font-semibold uppercase tracking-[0.07em] text-secondary-text";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

function getHistoryData(record: HistoryRecord, type: "old" | "new") {
  const data = type === "old" ? record.old_data : record.new_data;

  if (record.operation === "RESTORE" && data) {
    const key = type === "old" ? "data_before_restore" : "data_after_restore";

    const nested = data[key];

    if (nested && typeof nested === "object" && !Array.isArray(nested)) {
      return nested as Record<string, unknown>;
    }
  }

  return data ?? {};
}

function getRecordName(record: HistoryRecord) {
  const data =
    record.operation === "RESTORE"
      ? getHistoryData(record, "new")
      : (record.new_data ?? record.old_data);

  const name = data?.nama;

  if (typeof name === "string" && name.trim()) {
    return name;
  }

  if (record.operation === "TRUNCATE_EVENT") {
    return "Seluruh tabel Muda-Mudi";
  }

  return record.record_id
    ? `Data ID ${record.record_id}`
    : "Data tidak diketahui";
}

function getRecordDesa(record: HistoryRecord) {
  const data =
    record.operation === "RESTORE"
      ? getHistoryData(record, "new")
      : (record.new_data ?? record.old_data);

  const desa = data?.desa;

  return typeof desa === "string" ? desa : "-";
}

function getOperationVariant(
  operation: string,
): "success" | "warning" | "danger" | "info" | "neutral" {
  switch (operation) {
    case "INSERT":
      return "success";
    case "UPDATE":
      return "info";
    case "DELETE":
      return "danger";
    case "RESTORE":
      return "info";
    case "TRUNCATE":
    case "TRUNCATE_EVENT":
      return "warning";
    default:
      return "neutral";
  }
}

function formatValue(value: unknown) {
  if (value === null || value === undefined) return "-";
  if (typeof value === "boolean") return value ? "Ya" : "Tidak";

  if (typeof value === "object") {
    return JSON.stringify(value, null, 2);
  }

  return String(value);
}

function OperationBadge({ operation }: { operation: string }) {
  return (
    <Badge variant={getOperationVariant(operation)} size="sm">
      {OPERATION_LABELS[operation] ?? operation}
    </Badge>
  );
}

function HistoryEmpty() {
  return (
    <EmptyState
      title="Tidak ada riwayat aktivitas"
      description="Belum ada aktivitas yang sesuai dengan filter saat ini."
      className="py-10"
    />
  );
}

function DetailModal({
  record,
  onClose,
}: {
  record: HistoryRecord;
  onClose: () => void;
}) {
  const titleId = useId();

  const oldData = getHistoryData(record, "old");
  const newData = getHistoryData(record, "new");

  const fields = Array.from(
    new Set([...Object.keys(oldData), ...Object.keys(newData)]),
  );

  return (
    <ModalWrapper onClose={onClose} size="lg" ariaLabelledBy={titleId}>
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border-green px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border-green bg-light-green text-primary-green">
            <DetailIcon />
          </div>

          <div className="min-w-0">
            <h2 id={titleId} className="text-ui-lg font-bold text-primary-text">
              Detail Riwayat
            </h2>

            <p className="truncate text-ui-base text-secondary-text">
              {getRecordName(record)}
            </p>
          </div>
        </div>

        <IconButton
          label="Tutup detail"
          variant="ghost"
          size="sm"
          onClick={onClose}
        >
          ×
        </IconButton>
      </header>

      <div className="min-h-0 space-y-4 overflow-y-auto p-4 sm:p-5">
        <div className="grid grid-cols-2 gap-3 rounded-xl border border-border-green bg-main-bg p-3 sm:grid-cols-4">
          <div className="min-w-0">
            <p className="text-ui-sm text-secondary-text">Aktivitas</p>
            <div className="mt-1">
              <OperationBadge operation={record.operation} />
            </div>
          </div>

          <div className="min-w-0">
            <p className="text-ui-sm text-secondary-text">Waktu</p>
            <p className="mt-1 text-ui-base font-medium text-primary-text">
              {formatDate(record.changed_at)}
            </p>
          </div>

          <div className="min-w-0">
            <p className="text-ui-sm text-secondary-text">Admin</p>
            <p className="mt-1 break-all text-ui-base font-medium text-primary-text">
              {record.actor_email ?? "Tidak diketahui"}
            </p>
          </div>

          <div className="min-w-0">
            <p className="text-ui-sm text-secondary-text">Desa</p>
            <p className="mt-1 text-ui-base font-medium text-primary-text">
              {getRecordDesa(record)}
            </p>
          </div>
        </div>

        {record.operation === "TRUNCATE_EVENT" ? (
          <div className="rounded-xl border border-orange-200 bg-orange-50 p-4">
            <p className="text-ui-lg font-semibold text-orange-800">
              Aktivitas pengosongan tabel
            </p>

            <p className="mt-1 text-ui-base text-orange-700">
              Jumlah data terdampak: {String(newData.affected_rows ?? "-")}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border-green">
            <table className="w-full min-w-140 border-collapse text-left">
              <thead>
                <tr className="bg-main-bg">
                  <th className={HEADER_CELL}>Kolom</th>
                  <th className={HEADER_CELL}>Sebelum</th>
                  <th className={HEADER_CELL}>Sesudah</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border-green">
                {fields.map((field) => (
                  <tr key={field} className="hover:bg-main-bg">
                    <td className="px-3.5 py-2.5 text-ui-base font-semibold capitalize text-[#526159]">
                      {field.replaceAll("_", " ")}
                    </td>

                    <td className="whitespace-pre-wrap wrap-break-word px-3.5 py-2.5 text-ui-base text-secondary-text">
                      {formatValue(oldData[field])}
                    </td>

                    <td className="whitespace-pre-wrap wrap-break-word px-3.5 py-2.5 text-ui-base text-primary-text">
                      {formatValue(newData[field])}
                    </td>
                  </tr>
                ))}

                {fields.length === 0 && (
                  <tr>
                    <td
                      colSpan={3}
                      className="px-3 py-8 text-center text-ui-base text-secondary-text"
                    >
                      Tidak ada detail data.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {record.restored_at && (
          <div className="rounded-xl border border-[#CDE8D6] bg-light-green p-3">
            <p className="text-ui-base font-semibold text-primary-green">
              Data sudah dipulihkan
            </p>

            <p className="mt-1 text-ui-sm text-[#526159]">
              Waktu pemulihan: {formatDate(record.restored_at)}
            </p>
          </div>
        )}
      </div>
    </ModalWrapper>
  );
}

export default function HistoryPage({ initialData, initialTotal }: Props) {
  const [records, setRecords] = useState(initialData);
  const [total, setTotal] = useState(initialTotal);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<PageSize>(20);

  const [selectedRecord, setSelectedRecord] = useState<HistoryRecord | null>(
    null,
  );

  const [restoreCandidate, setRestoreCandidate] =
    useState<HistoryRecord | null>(null);

  const [isPending, startTransition] = useTransition();
  const [restoringId, setRestoringId] = useState<number | null>(null);

  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<Filters>(EMPTY_FILTERS);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const isBusy = isPending || restoringId !== null;

  function updateFilter<K extends keyof Filters>(key: K, value: Filters[K]) {
    setFilters((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function loadHistory(
    nextPage: number,
    nextFilters: Filters,
    nextPageSize: PageSize = pageSize,
  ) {
    startTransition(async () => {
      try {
        const result = await getMudamudiHistory({
          page: nextPage,
          pageSize: nextPageSize,
          operation: nextFilters.operation,
          dateFrom: nextFilters.dateFrom,
          dateTo: nextFilters.dateTo,
          actorEmail: nextFilters.actorEmail,
        });

        if (result.error) {
          alert(result.error);
          return;
        }

        setRecords(result.data);
        setTotal(result.total);
        setPage(nextPage);
      } catch (error) {
        console.error("Load history error:", error);
        alert("Gagal memuat riwayat aktivitas.");
      }
    });
  }

  function applyFilters() {
    if (
      filters.dateFrom &&
      filters.dateTo &&
      filters.dateFrom > filters.dateTo
    ) {
      alert("Tanggal awal tidak boleh melebihi tanggal akhir.");
      return;
    }

    setAppliedFilters({ ...filters });
    loadHistory(1, filters);
  }

  function resetFilters() {
    setFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    loadHistory(1, EMPTY_FILTERS);
  }

  function handlePageSizeChange(value: PageSize) {
    if (isBusy || value === pageSize) return;

    setPageSize(value);
    loadHistory(1, appliedFilters, value);
  }

  function handlePageChange(nextPage: number) {
    if (isBusy || nextPage < 1 || nextPage > totalPages || nextPage === page) {
      return;
    }

    loadHistory(nextPage, appliedFilters);
  }

  function requestRestore(record: HistoryRecord) {
    if (
      !["INSERT", "UPDATE", "DELETE"].includes(record.operation) ||
      record.restored_at ||
      isBusy
    ) {
      return;
    }

    setRestoreCandidate(record);
  }

  async function confirmRestore() {
    if (!restoreCandidate || isBusy) return;

    const record = restoreCandidate;
    setRestoringId(record.id);

    try {
      const result = await restoreMudamudiHistory(record.id);

      if (!result.success) {
        alert(result.error || "Gagal memulihkan data.");
        return;
      }

      setRestoreCandidate(null);
      setSelectedRecord(null);

      loadHistory(page, appliedFilters);
    } catch (error) {
      console.error("Restore error:", error);
      alert("Terjadi kesalahan saat memulihkan data.");
    } finally {
      setRestoringId(null);
    }
  }

  function getRestoreDescription(record: HistoryRecord) {
    switch (record.operation) {
      case "INSERT":
        return "membatalkan penambahan";
      case "UPDATE":
        return "mengembalikan perubahan";
      case "DELETE":
        return "memulihkan data yang dihapus";
      default:
        return "memulihkan data";
    }
  }

  function renderRestoreAction(record: HistoryRecord) {
    if (record.operation === "RESTORE") {
      return (
        <Badge variant="info" size="sm">
          Dipulihkan
        </Badge>
      );
    }

    if (!["INSERT", "UPDATE", "DELETE"].includes(record.operation)) {
      return <span className="text-ui-sm text-secondary-text">-</span>;
    }

    if (record.restored_at) {
      return (
        <span
          title={`Dipulihkan ${formatDate(record.restored_at)}`}
          className="text-ui-sm font-semibold text-primary-green"
        >
          Sudah Dipulihkan
        </span>
      );
    }

    return (
      <Button
        variant="outline"
        size="sm"
        onClick={() => requestRestore(record)}
        disabled={isBusy}
        className="border-[#CDE8D6] bg-light-green px-2 text-ui-sm font-semibold text-primary-green hover:bg-[#D5EBDD]"
      >
        Restore
      </Button>
    );
  }

  return (
    <PageContainer className="gap-4">
      <PageHeader
        eyebrow="MANAJEMEN DATA"
        title="Riwayat Aktivitas"
        description="Catatan perubahan data Muda-Mudi dan aktivitas admin."
        actions={
          <Badge variant="neutral" size="md">
            {total.toLocaleString("id-ID")} Aktivitas
          </Badge>
        }
      />

      {/* FILTER RIWAYAT */}
      <section className="rounded-2xl border border-border-green bg-white p-4 shadow-xs sm:p-5">
        <SectionHeader
          title="Filter Riwayat"
          description="Sesuaikan pencarian aktivitas berdasarkan jenis, tanggal, atau admin."
          className="mb-4"
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <FormSelect
            label="Jenis Aktivitas"
            value={filters.operation}
            onChange={(event) => updateFilter("operation", event.target.value)}
            options={OPERATION_OPTIONS}
            inputSize="sm"
          />

          <FormDatePicker
            label="Dari Tanggal"
            value={filters.dateFrom}
            onChange={(event) => updateFilter("dateFrom", event.target.value)}
            inputSize="sm"
          />

          <FormDatePicker
            label="Sampai Tanggal"
            min={filters.dateFrom || undefined}
            value={filters.dateTo}
            onChange={(event) => updateFilter("dateTo", event.target.value)}
            inputSize="sm"
          />

          <FormInput
            label="Email Admin"
            type="text"
            value={filters.actorEmail}
            onChange={(event) => updateFilter("actorEmail", event.target.value)}
            placeholder="Cari email admin..."
            inputSize="sm"
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={applyFilters}
            disabled={isBusy}
            isLoading={isPending}
          >
            Terapkan Filter
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={resetFilters}
            disabled={isBusy}
          >
            Reset
          </Button>
        </div>
      </section>

      {/* DAFTAR RIWAYAT */}
      <section className="overflow-hidden rounded-2xl border border-border-green bg-white shadow-xs">
        <div className="border-b border-border-green px-4 py-3">
          <SectionHeader
            title="Daftar Riwayat"
            description="Rekaman aktivitas perubahan data Muda-Mudi."
            actions={
              <Badge variant="neutral" size="sm">
                {records.length} Aktivitas
              </Badge>
            }
          />
        </div>

        {/* TABEL DESKTOP */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-250 table-fixed border-collapse text-center">
            <colgroup>
              <col className="w-[5%]" />
              <col className="w-[16%]" />
              <col className="w-[16%]" />
              <col className="w-[11%]" />
              <col className="w-[22%]" />
              <col className="w-[9%]" />
              <col className="w-[8%]" />
              <col className="w-[13%]" />
            </colgroup>

            <thead>
              <tr className="border-b border-border-green bg-main-bg">
                <th className={HEADER_CELL}>No.</th>
                <th className={HEADER_CELL}>Waktu</th>
                <th className={HEADER_CELL}>Admin</th>
                <th className={HEADER_CELL}>Aktivitas</th>
                <th className={HEADER_CELL}>Nama Muda-Mudi</th>
                <th className={HEADER_CELL}>Desa</th>
                <th className={HEADER_CELL}>Detail</th>
                <th className={HEADER_CELL}>Restore</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border-green">
              {records.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <HistoryEmpty />
                  </td>
                </tr>
              ) : (
                records.map((record, index) => (
                  <tr
                    key={record.id}
                    className="group transition-colors duration-150 hover:bg-main-bg"
                  >
                    <td className="px-3 py-3 align-middle">
                      <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-gray-100 px-1 text-ui-sm tabular-nums text-gray-500 group-hover:bg-light-green group-hover:text-primary-green">
                        {(page - 1) * pageSize + index + 1}
                      </span>
                    </td>

                    <td className="px-3 py-3 text-ui-base text-[#526159]">
                      {formatDate(record.changed_at)}
                    </td>

                    <td className="px-3 py-3">
                      <span
                        title={record.actor_email ?? ""}
                        className="block truncate text-ui-base font-medium text-primary-text"
                      >
                        {record.actor_email ?? "Tidak diketahui"}
                      </span>
                    </td>

                    <td className="px-3 py-3">
                      <OperationBadge operation={record.operation} />
                    </td>

                    <td className="px-3 py-3 text-left text-ui-lg font-medium text-primary-text">
                      <span className="block wrap-break-word">
                        {getRecordName(record)}
                      </span>
                    </td>

                    <td className="px-3 py-3 text-ui-base text-[#526159]">
                      {getRecordDesa(record)}
                    </td>

                    <td className="px-3 py-3">
                      <IconButton
                        label={`Detail riwayat ${getRecordName(record)}`}
                        variant="primary"
                        size="sm"
                        onClick={() => setSelectedRecord(record)}
                      >
                        <DetailIcon className="h-3 w-3" />
                      </IconButton>
                    </td>

                    <td className="px-3 py-3">{renderRestoreAction(record)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* KARTU MOBILE */}
        <div className="divide-y divide-border-green md:hidden">
          {records.length === 0 ? (
            <HistoryEmpty />
          ) : (
            records.map((record, index) => (
              <article
                key={record.id}
                className="p-3.5 transition-colors hover:bg-main-bg"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                      <span className="text-ui-sm tabular-nums text-secondary-text">
                        #{(page - 1) * pageSize + index + 1}
                      </span>

                      <OperationBadge operation={record.operation} />
                    </div>

                    <p className="wrap-break-word text-ui-lg font-semibold text-primary-text">
                      {getRecordName(record)}
                    </p>

                    <p className="mt-1 text-ui-sm text-secondary-text">
                      {getRecordDesa(record)}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedRecord(record)}
                      className="inline-flex items-center gap-1.5 px-2.5 text-ui-sm font-semibold text-primary-green hover:bg-light-green"
                    >
                      <DetailIcon className="h-3 w-3" />
                    </Button>

                    {renderRestoreAction(record)}
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-1.5 border-t border-border-green pt-2.5">
                  <p className="break-all text-ui-sm text-[#526159]">
                    <span className="font-semibold text-secondary-text">
                      Admin:{" "}
                    </span>
                    {record.actor_email ?? "Tidak diketahui"}
                  </p>

                  <p className="text-ui-sm text-secondary-text">
                    {formatDate(record.changed_at)}
                  </p>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      {/* RINGKASAN */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <p className="text-ui-base text-secondary-text">
          Menampilkan{" "}
          <span className="font-semibold tabular-nums text-primary-text">
            {records.length}
          </span>{" "}
          dari{" "}
          <span className="font-semibold tabular-nums text-primary-text">
            {total}
          </span>{" "}
          aktivitas
        </p>

        {isPending && (
          <p className="text-ui-base text-secondary-text">
            Memuat riwayat aktivitas...
          </p>
        )}
      </div>

      {/* PAGINATION */}
      <Pagination
        currentPage={page}
        totalPages={totalPages}
        itemsPerPage={pageSize}
        perPageOptions={PER_PAGE_OPTIONS}
        onItemsPerPageChange={handlePageSizeChange}
        onGoToPage={handlePageChange}
      />

      {/* DETAIL MODAL */}
      {selectedRecord && (
        <DetailModal
          record={selectedRecord}
          onClose={() => setSelectedRecord(null)}
        />
      )}

      {/* RESTORE CONFIRMATION */}
      {restoreCandidate && (
        <ConfirmationDialog
          title="Pulihkan Data?"
          subtitle="Konfirmasi pemulihan riwayat aktivitas."
          message={
            <>
              Apakah Anda yakin ingin{" "}
              <strong>{getRestoreDescription(restoreCandidate)}</strong> untuk{" "}
              <strong>{getRecordName(restoreCandidate)}</strong>?
            </>
          }
          warningNote="Proses ini akan tercatat sebagai aktivitas baru dalam riwayat."
          confirmLabel="Ya, Pulihkan"
          cancelLabel="Batal"
          confirmVariant="primary"
          isLoading={restoringId === restoreCandidate.id}
          onConfirm={confirmRestore}
          onClose={() => {
            if (restoringId === null) {
              setRestoreCandidate(null);
            }
          }}
        />
      )}
    </PageContainer>
  );
}
