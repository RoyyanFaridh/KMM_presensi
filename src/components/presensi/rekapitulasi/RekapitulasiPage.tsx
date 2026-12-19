"use client";

import { useEffect, useMemo, useState } from "react";

import {
  getRekapitulasiPresensi,
  getRekapitulasiPresensiExport,
  getRekapitulasiKegiatanExportOptions,
} from "../../../backend/presensi/actions";

import type {
  RekapitulasiPresensi,
  RekapitulasiKegiatan,
} from "../../../backend/presensi/types";

import { exportRekapitulasiExcel } from "../../../backend/presensi/exportRekapitulasiExcel";

import RekapitulasiFilter from "./RekapitulasiFilter";
import RekapitulasiTable from "./RekapitulasiTable";
import RekapitulasiExportModal, {
  type ExportFilters,
} from "./RekapitulasiExportModal";

import {
  PageContainer,
  PageHeader,
  Button,
  DownloadIcon,
  AlertCircleIcon,
} from "../../common";

type Props = {
  adminDesa: string | null;
};

type RekapitulasiResult = {
  data: RekapitulasiPresensi;
  pagination: {
    page: number;
    itemsPerPage: number;
    totalItems: number;
    totalPages: number;
  };
  error?: string;
};

type RekapitulasiParams = {
  page: number;
  itemsPerPage: number;
  search: string;
  bulan?: string;
  kegiatanId?: number;
  desa?: string;
  kelompok?: string;
  kelas?: string;
};

const EMPTY_DATA: RekapitulasiPresensi = {
  mudamudi: [],
  kegiatan: [],
  kehadiran: [],
};

const EMPTY_EXPORT_FILTERS: ExportFilters = {
  bulan: "",
  kegiatanId: "",
  desa: [],
  kelompok: [],
  kelas: [],
  search: "",
};

const SEARCH_DEBOUNCE_MS = 400;

function getMonthValue(tanggal: string): string {
  return tanggal.slice(0, 7);
}

function formatBulan(tanggal: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(`${tanggal}T00:00:00+07:00`));
}

function sortKegiatanByDate<T extends { tanggal_mulai: string }>(
  kegiatan: T[],
): T[] {
  return [...kegiatan].sort(
    (a, b) =>
      new Date(`${b.tanggal_mulai}T00:00:00+07:00`).getTime() -
      new Date(`${a.tanggal_mulai}T00:00:00+07:00`).getTime(),
  );
}

function createBulanOptions(
  kegiatan: RekapitulasiKegiatan[],
): { value: string; label: string }[] {
  const bulan = new Map<string, string>();

  kegiatan.forEach((item) => {
    const value = getMonthValue(item.tanggal_mulai);

    if (!bulan.has(value)) {
      bulan.set(value, formatBulan(item.tanggal_mulai));
    }
  });

  return Array.from(bulan.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([value, label]) => ({ value, label }));
}

export default function RekapitulasiPage({ adminDesa }: Props) {
  const [data, setData] = useState<RekapitulasiPresensi>(EMPTY_DATA);
  const [allExportKegiatan, setAllExportKegiatan] = useState<
    RekapitulasiKegiatan[]
  >([]);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [selectedBulan, setSelectedBulan] = useState("");
  const [selectedKegiatan, setSelectedKegiatan] = useState("");
  const [selectedDesa, setSelectedDesa] = useState(adminDesa ?? "");
  const [selectedKelompok, setSelectedKelompok] = useState("");
  const [selectedKelas, setSelectedKelas] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);
  const [totalItems, setTotalItems] = useState(0);

  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);

  const [error, setError] = useState("");

  const [showExportModal, setShowExportModal] = useState(false);
  const [exportFilters, setExportFilters] =
    useState<ExportFilters>(EMPTY_EXPORT_FILTERS);

  useEffect(() => {
    setCurrentPage(1);
    setSelectedDesa(adminDesa ?? "");
    setSelectedKelompok("");
  }, [adminDesa]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const nextSearch = searchInput.trim();

      if (nextSearch !== search) {
        setCurrentPage(1);
        setSearch(nextSearch);
      }
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timeout);
  }, [searchInput, search]);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      setLoading(true);
      setError("");

      const params: RekapitulasiParams = {
        page: currentPage,
        itemsPerPage,
        search,
        bulan: selectedBulan || undefined,
        kegiatanId: selectedKegiatan ? Number(selectedKegiatan) : undefined,
        desa: selectedDesa || undefined,
        kelompok: selectedKelompok || undefined,
        kelas: selectedKelas || undefined,
      };

      try {
        const result = (await getRekapitulasiPresensi(
          params,
        )) as RekapitulasiResult;

        if (cancelled) return;

        if (result.error) {
          setError(result.error);
          return;
        }

        setData(result.data);
        setTotalItems(result.pagination.totalItems);
      } catch (err) {
        if (cancelled) return;

        console.error("Gagal memuat rekapitulasi:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat memuat rekapitulasi presensi.",
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
          setHasLoaded(true);
        }
      }
    }

    void loadData();

    return () => {
      cancelled = true;
    };
  }, [
    currentPage,
    itemsPerPage,
    search,
    selectedBulan,
    selectedKegiatan,
    selectedDesa,
    selectedKelompok,
    selectedKelas,
  ]);

  useEffect(() => {
    let cancelled = false;

    async function loadExportOptions() {
      try {
        const result = await getRekapitulasiKegiatanExportOptions();

        if (cancelled) return;

        if ("error" in result) {
          console.error("Gagal memuat pilihan kegiatan ekspor:", result.error);
          return;
        }

        setAllExportKegiatan(result.data);
      } catch (err) {
        if (!cancelled) {
          console.error("Gagal memuat pilihan kegiatan ekspor:", err);
        }
      }
    }

    void loadExportOptions();

    return () => {
      cancelled = true;
    };
  }, []);

  const bulanOptions = useMemo(
    () => createBulanOptions(data.kegiatan),
    [data.kegiatan],
  );

  const kegiatanOptions = useMemo(
    () => sortKegiatanByDate(data.kegiatan),
    [data.kegiatan],
  );

  const filteredKegiatan = useMemo(
    () =>
      kegiatanOptions.filter(
        (kegiatan) =>
          !selectedKegiatan || kegiatan.id.toString() === selectedKegiatan,
      ),
    [kegiatanOptions, selectedKegiatan],
  );

  const exportBulanOptions = useMemo(
    () => createBulanOptions(allExportKegiatan),
    [allExportKegiatan],
  );

  const exportKegiatanOptions = useMemo(
    () =>
      sortKegiatanByDate(
        allExportKegiatan.filter(
          (kegiatan) =>
            !exportFilters.bulan ||
            getMonthValue(kegiatan.tanggal_mulai) === exportFilters.bulan,
        ),
      ),
    [allExportKegiatan, exportFilters.bulan],
  );

  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));

  useEffect(() => {
    if (
      selectedKegiatan &&
      !kegiatanOptions.some(
        (kegiatan) => kegiatan.id.toString() === selectedKegiatan,
      )
    ) {
      setCurrentPage(1);
      setSelectedKegiatan("");
    }
  }, [kegiatanOptions, selectedKegiatan]);

  useEffect(() => {
    if (
      exportFilters.kegiatanId &&
      !exportKegiatanOptions.some(
        (kegiatan) => kegiatan.id.toString() === exportFilters.kegiatanId,
      )
    ) {
      setExportFilters((previous) => ({
        ...previous,
        kegiatanId: "",
      }));
    }
  }, [exportKegiatanOptions, exportFilters.kegiatanId]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  function updateFilter<T>(setter: (value: T) => void, value: T) {
    setCurrentPage(1);
    setter(value);
  }

  function handleDesaChange(value: string) {
    setCurrentPage(1);
    setSelectedDesa(value);
    setSelectedKelompok("");
  }

  function handleItemsPerPageChange(value: number) {
    setCurrentPage(1);
    setItemsPerPage(value);
  }

  function openExportModal() {
    setExportFilters({
      bulan: selectedBulan,
      kegiatanId: selectedKegiatan,
      desa: selectedDesa ? [selectedDesa] : [],
      kelompok: selectedKelompok ? [selectedKelompok] : [],
      kelas: selectedKelas ? [selectedKelas] : [],
      search: searchInput,
    });

    setShowExportModal(true);
  }

  function closeExportModal() {
    setShowExportModal(false);
  }

  async function handleExportExcel(filters: ExportFilters) {
    const exportParams = {
      bulan: filters.bulan || undefined,
      kegiatanId: filters.kegiatanId ? Number(filters.kegiatanId) : undefined,
      desa:
        adminDesa !== null
          ? [adminDesa]
          : filters.desa.length > 0
            ? filters.desa
            : undefined,
      kelompok: filters.kelompok.length > 0 ? filters.kelompok : undefined,
      kelas: filters.kelas.length > 0 ? filters.kelas : undefined,
      search: filters.search.trim() || undefined,
    };

    const result = await getRekapitulasiPresensiExport(exportParams);

    if ("error" in result) {
      throw new Error(result.error);
    }

    await exportRekapitulasiExcel({
      data: result.data,
      filters: exportParams,
    });

    setShowExportModal(false);
  }

  return (
    <PageContainer className="sikema-ui-match gap-4 py-5">
      <PageHeader
        eyebrow="Presensi"
        title="Rekapitulasi Presensi"
        description="Lihat riwayat kehadiran Generus pada setiap kegiatan."
        className="shrink-0"
        actions={
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={openExportModal}
            aria-label="Ekspor Excel"
            title="Ekspor Excel"
            leftIcon={<DownloadIcon className="h-4 w-4" />}
            className="shrink-0"
          >
            <span className="hidden sm:inline">Ekspor Excel</span>
          </Button>
        }
      />

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-status-danger/20 bg-status-danger-bg px-4 py-3 text-ui-lg leading-5 text-status-danger"
        >
          <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <RekapitulasiFilter
        search={searchInput}
        selectedMonth={selectedBulan}
        selectedKegiatan={selectedKegiatan}
        selectedDesa={selectedDesa}
        selectedKelompok={selectedKelompok}
        selectedKelas={selectedKelas}
        kegiatan={kegiatanOptions}
        bulanOptions={bulanOptions}
        mudamudi={data.mudamudi}
        adminDesa={adminDesa}
        onSearchChange={setSearchInput}
        onMonthChange={(value) => updateFilter(setSelectedBulan, value)}
        onKegiatanChange={(value) => updateFilter(setSelectedKegiatan, value)}
        onDesaChange={handleDesaChange}
        onKelompokChange={(value) => updateFilter(setSelectedKelompok, value)}
        onKelasChange={(value) => updateFilter(setSelectedKelas, value)}
      />

      <div className="flex min-h-100 min-w-0 flex-1 flex-col overflow-hidden">
        {loading && hasLoaded && (
          <div
            role="status"
            className="flex shrink-0 items-center gap-2 border-b border-accent-green/30 bg-light-green px-4 py-2 text-ui-lg text-hover-green"
          >
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-accent-green/40 border-t-primary-green" />
            Memperbarui rekapitulasi...
          </div>
        )}

        <div className="flex min-h-0 flex-1 flex-col" aria-busy={loading}>
          <RekapitulasiTable
            loading={loading && !hasLoaded}
            mudaMudi={data.mudamudi}
            kegiatan={filteredKegiatan}
            kehadiran={data.kehadiran}
            currentPage={currentPage}
            totalPages={totalPages}
            itemsPerPage={itemsPerPage}
            totalItems={totalItems}
            onItemsPerPageChange={handleItemsPerPageChange}
            onGoToPage={setCurrentPage}
          />
        </div>
      </div>

      {showExportModal && (
        <RekapitulasiExportModal
          adminDesa={adminDesa}
          filters={exportFilters}
          bulanOptions={exportBulanOptions}
          kegiatanOptions={exportKegiatanOptions}
          onFiltersChange={setExportFilters}
          onClose={closeExportModal}
          onExport={handleExportExcel}
        />
      )}
    </PageContainer>
  );
}
