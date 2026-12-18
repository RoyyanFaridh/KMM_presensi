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

function getMonthValue(tanggal: string) {
  return tanggal.slice(0, 7);
}

function formatBulan(tanggal: string) {
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(`${tanggal}T00:00:00+07:00`));
}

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

type Props = {
  adminDesa: string | null;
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

export default function RekapitulasiPage({ adminDesa }: Props) {
  const [data, setData] = useState<RekapitulasiPresensi>(EMPTY_DATA);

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

  const [allExportKegiatan, setAllExportKegiatan] = useState<
    RekapitulasiKegiatan[]
  >([]);

  const [showExportModal, setShowExportModal] = useState(false);
  const [exportFilters, setExportFilters] =
    useState<ExportFilters>(EMPTY_EXPORT_FILTERS);
  const [exportLoading, setExportLoading] = useState(false);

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
    }, 400);

    return () => window.clearTimeout(timeout);
  }, [searchInput, search]);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      setLoading(true);
      setError("");

      try {
        const result = (await getRekapitulasiPresensi({
          page: currentPage,
          itemsPerPage,
          search,
          bulan: selectedBulan || undefined,
          kegiatanId: selectedKegiatan ? Number(selectedKegiatan) : undefined,
          desa: selectedDesa || undefined,
          kelompok: selectedKelompok || undefined,
          kelas: selectedKelas || undefined,
        })) as RekapitulasiResult;

        if (cancelled) return;

        if ("error" in result) {
          setError(result.error ?? "Gagal memuat data rekapitulasi.");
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

  const bulanOptions = useMemo(() => {
    const bulan = new Map<string, string>();

    data.kegiatan.forEach((kegiatan) => {
      const value = getMonthValue(kegiatan.tanggal_mulai);

      if (!bulan.has(value)) {
        bulan.set(value, formatBulan(kegiatan.tanggal_mulai));
      }
    });

    return Array.from(bulan.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([value, label]) => ({ value, label }));
  }, [data.kegiatan]);

  const kegiatanOptions = useMemo(
    () =>
      [...data.kegiatan].sort(
        (a, b) =>
          new Date(`${b.tanggal_mulai}T00:00:00+07:00`).getTime() -
          new Date(`${a.tanggal_mulai}T00:00:00+07:00`).getTime(),
      ),
    [data.kegiatan],
  );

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

  const filteredKegiatan = useMemo(
    () =>
      kegiatanOptions.filter(
        (kegiatan) =>
          !selectedKegiatan || kegiatan.id.toString() === selectedKegiatan,
      ),
    [kegiatanOptions, selectedKegiatan],
  );

  const exportBulanOptions = useMemo(() => {
    const bulan = new Map<string, string>();

    allExportKegiatan.forEach((kegiatan) => {
      const value = getMonthValue(kegiatan.tanggal_mulai);

      if (!bulan.has(value)) {
        bulan.set(value, formatBulan(kegiatan.tanggal_mulai));
      }
    });

    return Array.from(bulan.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([value, label]) => ({ value, label }));
  }, [allExportKegiatan]);

  const exportKegiatanOptions = useMemo(
    () =>
      [...allExportKegiatan]
        .filter(
          (kegiatan) =>
            !exportFilters.bulan ||
            getMonthValue(kegiatan.tanggal_mulai) === exportFilters.bulan,
        )
        .sort(
          (a, b) =>
            new Date(`${b.tanggal_mulai}T00:00:00+07:00`).getTime() -
            new Date(`${a.tanggal_mulai}T00:00:00+07:00`).getTime(),
        ),
    [allExportKegiatan, exportFilters.bulan],
  );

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
    if (exportLoading) return;
    setShowExportModal(false);
  }

  async function handleExportExcel(filters: ExportFilters) {
    setExportLoading(true);

    try {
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
    } finally {
      setExportLoading(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  useEffect(() => {
    if (!showExportModal) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !exportLoading) {
        setShowExportModal(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showExportModal, exportLoading]);

  function updateFilter<T>(setter: (value: T) => void, value: T) {
    setCurrentPage(1);
    setter(value);
  }

  function handleItemsPerPageChange(value: number) {
    setCurrentPage(1);
    setItemsPerPage(value);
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
        onDesaChange={(value) => {
          setCurrentPage(1);
          setSelectedDesa(value);
          setSelectedKelompok("");
        }}
        onKelompokChange={(value) => updateFilter(setSelectedKelompok, value)}
        onKelasChange={(value) => updateFilter(setSelectedKelas, value)}
      />

      <div className="flex min-h-100 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border-green bg-card-bg shadow-sm">
        {loading && hasLoaded && (
          <div
            role="status"
            className="flex shrink-0 items-center gap-2 border-b border-accent-green/30 bg-light-green px-4 py-2 text-ui-lg text-hover-green"
          >
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-accent-green/40 border-t-primary-green" />
            Memperbarui rekapitulasi...
          </div>
        )}

        <div className="min-h-0 flex-1" aria-busy={loading}>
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
