import { useMemo, useState } from "react";

import type {
  Mudamudi,
  SortKey,
  SortConfig,
} from "../../backend/mudamudi/types";

import {
  DESA_OPTIONS,
  KELOMPOK_BY_DESA,
} from "../../backend/mudamudi/constants";

const DEFAULT_SORT: SortConfig = {
  key: "created_at",
  direction: "desc",
};

function compareValues(
  valueA: string | number | null | undefined,
  valueB: string | number | null | undefined,
  key: SortKey,
  direction: "asc" | "desc",
) {
  // Nilai kosong ditempatkan di bagian akhir.
  const isEmptyA = valueA === null || valueA === undefined || valueA === "";
  const isEmptyB = valueB === null || valueB === undefined || valueB === "";

  if (isEmptyA && isEmptyB) return 0;
  if (isEmptyA) return 1;
  if (isEmptyB) return -1;

  let comparison = 0;

  // Tahun lahir dibandingkan secara numerik.
  if (key === "tahun_lahir") {
    comparison = Number(valueA) - Number(valueB);
  } else {
    comparison = String(valueA).localeCompare(String(valueB), "id", {
      sensitivity: "base",
      numeric: true,
    });
  }

  return direction === "asc" ? comparison : -comparison;
}

export function useMudamudiFilter(
  initialData: Mudamudi[],
  adminDesa: string | null,
) {
  const [search, setSearch] = useState("");

  const [filterDesa, setFilterDesa] = useState<string[]>([]);
  const [filterJenisKelamin, setFilterJenisKelamin] = useState<string[]>([]);
  const [filterAsalPeserta, setFilterAsalPeserta] = useState<string[]>([]);
  const [filterJenjang, setFilterJenjang] = useState<string[]>([]);
  const [filterKelas, setFilterKelas] = useState<string[]>([]);
  const [filterKelompok, setFilterKelompok] = useState<string[]>([]);

  const [sortConfig, setSortConfig] = useState<SortConfig>(DEFAULT_SORT);

  const isSuperAdmin = adminDesa === null;

  // Opsi kelompok mengikuti wilayah admin atau desa yang dipilih.
  const kelompokFilterOptions = useMemo(() => {
    if (adminDesa !== null) {
      return [
        ...(KELOMPOK_BY_DESA[adminDesa as keyof typeof KELOMPOK_BY_DESA] ?? []),
      ];
    }

    if (filterDesa.length === 0) {
      return Object.values(KELOMPOK_BY_DESA).flat();
    }

    return filterDesa.flatMap(
      (desa) => KELOMPOK_BY_DESA[desa as keyof typeof KELOMPOK_BY_DESA] ?? [],
    );
  }, [adminDesa, filterDesa]);

  const displayedData = useMemo(() => {
    let result = [...initialData];

    // Batasi data sesuai wilayah admin desa.
    // Peserta Pondok dengan desa NULL otomatis tidak masuk.
    if (adminDesa !== null) {
      result = result.filter((item) => item.desa === adminDesa);
    }

    // Pencarian nama.
    if (search.trim()) {
      const keyword = search.trim().toLowerCase();

      result = result.filter((item) =>
        item.nama.toLowerCase().includes(keyword),
      );
    }

    // Filter desa untuk admin daerah.
    if (isSuperAdmin && filterDesa.length > 0) {
      result = result.filter(
        (item) => item.desa !== null && filterDesa.includes(item.desa),
      );
    }

    // Filter jenis kelamin.
    if (filterJenisKelamin.length > 0) {
      result = result.filter(
        (item) =>
          item.jenis_kelamin !== null &&
          filterJenisKelamin.includes(item.jenis_kelamin),
      );
    }

    // Filter asal peserta.
    if (filterAsalPeserta.length > 0) {
      result = result.filter((item) =>
        filterAsalPeserta.includes(item.asal_peserta),
      );
    }

    // Filter jenjang.
    if (filterJenjang.length > 0) {
      result = result.filter(
        (item) => item.jenjang !== null && filterJenjang.includes(item.jenjang),
      );
    }

    // Filter kelas.
    if (filterKelas.length > 0) {
      result = result.filter((item) => filterKelas.includes(item.kelas));
    }

    // Filter kelompok.
    if (filterKelompok.length > 0) {
      result = result.filter(
        (item) =>
          item.kelompok !== null && filterKelompok.includes(item.kelompok),
      );
    }

    // Sorting.
    if (sortConfig) {
      result.sort((a, b) => {
        if (sortConfig.key === "created_at") {
          const dateA = new Date(a.created_at).getTime();
          const dateB = new Date(b.created_at).getTime();

          return sortConfig.direction === "asc" ? dateA - dateB : dateB - dateA;
        }

        const valueA = a[sortConfig.key];
        const valueB = b[sortConfig.key];

        return compareValues(
          valueA,
          valueB,
          sortConfig.key,
          sortConfig.direction,
        );
      });
    }

    return result;
  }, [
    initialData,
    adminDesa,
    isSuperAdmin,
    search,
    filterDesa,
    filterJenisKelamin,
    filterAsalPeserta,
    filterJenjang,
    filterKelas,
    filterKelompok,
    sortConfig,
  ]);

  function toggleSort(key: SortKey) {
    setSortConfig((prev) => {
      if (!prev || prev.key !== key) {
        return {
          key,
          direction: "asc",
        };
      }

      if (prev.direction === "asc") {
        return {
          key,
          direction: "desc",
        };
      }

      return DEFAULT_SORT;
    });
  }

  function sortIndicator(key: SortKey) {
    if (!sortConfig || sortConfig.key !== key) {
      return "";
    }

    return sortConfig.direction === "asc" ? " ▲" : " ▼";
  }

  function resetAll() {
    setSearch("");
    setFilterJenisKelamin([]);
    setFilterAsalPeserta([]);
    setFilterJenjang([]);
    setFilterKelas([]);
    setFilterKelompok([]);
    setFilterDesa([]);
    setSortConfig(DEFAULT_SORT);
  }

  const hasActiveFilters = Boolean(
    search.trim() ||
    filterJenisKelamin.length > 0 ||
    filterAsalPeserta.length > 0 ||
    filterJenjang.length > 0 ||
    filterKelas.length > 0 ||
    filterKelompok.length > 0 ||
    (isSuperAdmin && filterDesa.length > 0),
  );

  const filterKey = [
    search,
    filterDesa.join(","),
    filterJenisKelamin.join(","),
    filterAsalPeserta.join(","),
    filterJenjang.join(","),
    filterKelas.join(","),
    filterKelompok.join(","),
    sortConfig?.key ?? "",
    sortConfig?.direction ?? "",
  ].join("|");

  return {
    search,
    setSearch,

    filterDesa,
    setFilterDesa,

    filterJenisKelamin,
    setFilterJenisKelamin,

    filterAsalPeserta,
    setFilterAsalPeserta,

    filterJenjang,
    setFilterJenjang,

    filterKelas,
    setFilterKelas,

    filterKelompok,
    setFilterKelompok,

    kelompokFilterOptions,

    desaOptions: isSuperAdmin
      ? DESA_OPTIONS
      : adminDesa !== null
        ? [adminDesa]
        : [],

    sortConfig,
    setSortConfig,

    displayedData,

    toggleSort,
    sortIndicator,
    resetAll,

    hasActiveFilters,
    filterKey,
  };
}
