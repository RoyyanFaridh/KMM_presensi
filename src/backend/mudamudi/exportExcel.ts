import ExcelJS from "exceljs";
import { Mudamudi } from "./types";

import {
  ASAL_PESERTA_OPTIONS,
  DESA_OPTIONS,
  JENIS_KELAMIN_OPTIONS,
  JENJANG_OPTIONS,
  JENJANG_BY_KELAS,
  KELOMPOK_BY_DESA,
  calculateKelasFromJenjang,
} from "./constants";

type ExportOptions = {
  data: Mudamudi[];
  adminDesa: string | null;
};

const HEADER = [
  "No",
  "Desa",
  "Kelompok",
  "Nama Lengkap",
  "Asal Peserta",
  "Jenis Kelamin",
  "Tempat",
  "Tahun Lahir",
  "No HP",
  "Pekerjaan",
  "Jenjang",
  "Kelas",
  "Alamat",
] as const;

const FONT_NAME = "Arial";
const FONT_SIZE = 10;
const VALIDATION_LAST_ROW = 1000;

const BORDER_STYLE: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: "FFD9D9D9" } },
  bottom: { style: "thin", color: { argb: "FFD9D9D9" } },
  left: { style: "thin", color: { argb: "FFD9D9D9" } },
  right: { style: "thin", color: { argb: "FFD9D9D9" } },
};

/**
 * Mapping jenjang ke kelas berdasarkan constants.ts.
 */
const JENJANG_KELAS_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(JENJANG_BY_KELAS).flatMap(([kelas, jenjangList]) =>
    jenjangList.map((jenjang) => [jenjang, kelas]),
  ),
);

/**
 * Mengambil urutan kelompok berdasarkan desa.
 * Nilai null atau tidak dikenal ditempatkan di urutan terakhir.
 */
function getKelompokIndex(
  desa: string | null,
  kelompok: string | null,
): number {
  if (!desa || !kelompok) return Number.MAX_SAFE_INTEGER;

  const options = KELOMPOK_BY_DESA[desa as keyof typeof KELOMPOK_BY_DESA];

  if (!options) return Number.MAX_SAFE_INTEGER;

  const index = options.indexOf(kelompok as never);

  return index === -1 ? Number.MAX_SAFE_INTEGER : index;
}

/**
 * Mengambil urutan desa.
 * Nilai null atau tidak dikenal ditempatkan di urutan terakhir.
 */
function getDesaIndex(desa: string | null): number {
  if (!desa) return Number.MAX_SAFE_INTEGER;

  const index = (DESA_OPTIONS as readonly string[]).indexOf(desa);

  return index === -1 ? Number.MAX_SAFE_INTEGER : index;
}

/**
 * Urutan export:
 * 1. Umum berdasarkan desa, kelompok, lalu nama.
 * 2. Pondok berdasarkan nama.
 */
function sortByDesaThenKelompokThenNama(data: Mudamudi[]): Mudamudi[] {
  return [...data].sort((a, b) => {
    const asalA = normalizeAsalPeserta(a.asal_peserta);
    const asalB = normalizeAsalPeserta(b.asal_peserta);

    // Umum ditampilkan lebih dahulu daripada Pondok.
    if (asalA !== asalB) {
      return asalA === "Umum" ? -1 : 1;
    }

    // Pondok tidak memiliki desa dan kelompok.
    if (asalA === "Pondok") {
      return a.nama.localeCompare(b.nama, "id", {
        sensitivity: "base",
      });
    }

    const desaDifference = getDesaIndex(a.desa) - getDesaIndex(b.desa);

    if (desaDifference !== 0) return desaDifference;

    const kelompokDifference =
      getKelompokIndex(a.desa, a.kelompok) -
      getKelompokIndex(b.desa, b.kelompok);

    if (kelompokDifference !== 0) return kelompokDifference;

    return a.nama.localeCompare(b.nama, "id", {
      sensitivity: "base",
    });
  });
}

function toCapitalEachWord(value: string | null | undefined): string {
  if (!value) return "";

  return value
    .trim()
    .toLocaleLowerCase("id-ID")
    .replace(
      /(^|[\s-])([\p{L}])/gu,
      (_, separator: string, letter: string) =>
        separator + letter.toLocaleUpperCase("id-ID"),
    );
}

function normalizeAsalPeserta(value: string | null | undefined): string {
  if (!value?.trim()) {
    return "Umum";
  }

  const normalized = value.trim().toLocaleLowerCase("id-ID");

  return (
    ASAL_PESERTA_OPTIONS.find(
      (option) => option.toLocaleLowerCase("id-ID") === normalized,
    ) ?? "Umum"
  );
}

function getTimestamp(): string {
  const now = new Date();

  const pad = (value: number) => String(value).padStart(2, "0");

  const tanggal = `${now.getFullYear()}-${pad(
    now.getMonth() + 1,
  )}-${pad(now.getDate())}`;

  const jam = `${pad(now.getHours())}-${pad(now.getMinutes())}`;

  return `${tanggal}_${jam}`;
}

function setCellAlignment(
  cell: ExcelJS.Cell,
  horizontal: ExcelJS.Alignment["horizontal"] = "center",
): void {
  cell.alignment = {
    horizontal,
    vertical: "middle",
    wrapText: true,
  };
}

function applyDataValidation(
  sheet: ExcelJS.Worksheet,
  column: "E" | "F" | "K",
  values: readonly string[],
  promptTitle: string,
  prompt: string,
): void {
  const formula = `"${values.join(",")}"`;

  for (let rowNumber = 2; rowNumber <= VALIDATION_LAST_ROW; rowNumber++) {
    sheet.getCell(`${column}${rowNumber}`).dataValidation = {
      type: "list",
      allowBlank: true,
      formulae: [formula],
      showInputMessage: true,
      promptTitle,
      prompt,
      showErrorMessage: true,
      errorStyle: "stop",
      errorTitle: "Pilihan tidak valid",
      error: "Silakan pilih salah satu opsi dari daftar.",
    };
  }
}

/**
 * Kolom K = Jenjang
 * Kolom L = Kelas hasil formula
 * Kolom N = Kelas Awal (hidden, fallback)
 *
 * Untuk Umum:
 * Kelas dihitung berdasarkan jenjang.
 *
 * Untuk Pondok:
 * Jenjang kosong, sehingga kelas menggunakan Kelas Awal.
 */
function getKelasFormula(rowNumber: number): string {
  const jenjangCell = `K${rowNumber}`;
  const kelasAwalCell = `N${rowNumber}`;

  const mappings = Object.entries(JENJANG_KELAS_MAP);

  let formula = kelasAwalCell;

  for (let index = mappings.length - 1; index >= 0; index--) {
    const [jenjang, kelas] = mappings[index];

    formula = `IF(${jenjangCell}="${jenjang}","${kelas}",${formula})`;
  }

  return `IF(${jenjangCell}="","${kelasAwalCell}",${formula})`;
}

function getKelasFormulaResult(
  jenjang: string | null | undefined,
  kelasAwal: string | null | undefined,
): string {
  if (!jenjang) return kelasAwal ?? "";

  return calculateKelasFromJenjang(jenjang) || kelasAwal || "";
}

function unlockEditableCells(sheet: ExcelJS.Worksheet): void {
  /**
   * A = No
   * B = Desa
   * C = Kelompok
   * D = Nama Lengkap
   * E = Asal Peserta
   * F = Jenis Kelamin
   * G = Tempat
   * H = Tahun Lahir
   * I = No HP
   * J = Pekerjaan
   * K = Jenjang
   * L = Kelas (formula, locked)
   * M = Alamat
   * N = Kelas Awal (hidden, locked)
   */
  const editableColumns = [
    "A",
    "B",
    "C",
    "D",
    "E",
    "F",
    "G",
    "H",
    "I",
    "J",
    "K",
    "M",
  ];

  for (let rowNumber = 2; rowNumber <= VALIDATION_LAST_ROW; rowNumber++) {
    editableColumns.forEach((column) => {
      sheet.getCell(`${column}${rowNumber}`).protection = {
        locked: false,
      };
    });

    sheet.getCell(`L${rowNumber}`).protection = {
      locked: true,
    };

    sheet.getCell(`N${rowNumber}`).protection = {
      locked: true,
    };
  }
}

export async function exportPresensiExcel({
  data,
  adminDesa,
}: ExportOptions): Promise<void> {
  // Hanya mengambil peserta aktif.
  const activeData = data.filter((item) => !item.deleted_at);

  // Admin desa hanya dapat mengekspor data desanya.
  // Pondok tidak ikut masuk karena desa bernilai null.
  const scopedData = adminDesa
    ? activeData.filter((item) => item.desa === adminDesa)
    : activeData;

  const sorted = sortByDesaThenKelompokThenNama(scopedData);

  const workbook = new ExcelJS.Workbook();

  workbook.creator = "GENARA";
  workbook.subject = "Database Generus";
  workbook.title = "Database Generus";
  workbook.created = new Date();
  workbook.modified = new Date();
  workbook.calcProperties.fullCalcOnLoad = true;

  const sheet = workbook.addWorksheet("Database", {
    views: [
      {
        state: "frozen",
        ySplit: 1,
        activeCell: "A2",
      },
    ],
    properties: {
      defaultRowHeight: 18,
    },
  });

  // Struktur kolom mengikuti HEADER.
  // N digunakan untuk menyimpan Kelas Awal dan disembunyikan.
  sheet.columns = [
    { key: "no", width: 6 },
    { key: "desa", width: 16 },
    { key: "kelompok", width: 18 },
    { key: "nama", width: 30 },
    { key: "asal_peserta", width: 16 },
    { key: "jenis_kelamin", width: 18 },
    { key: "tempat", width: 18 },
    { key: "tahun_lahir", width: 14 },
    { key: "no_hp", width: 18 },
    { key: "pekerjaan", width: 22 },
    { key: "jenjang", width: 16 },
    { key: "kelas", width: 18 },
    { key: "alamat", width: 38 },
    { key: "kelas_awal", width: 18, hidden: true },
  ];

  const headerRow = sheet.addRow([...HEADER, "Kelas Awal"]);

  headerRow.height = 30;

  headerRow.eachCell((cell) => {
    cell.font = {
      name: FONT_NAME,
      size: FONT_SIZE,
      bold: true,
    };

    setCellAlignment(cell, "center");
    cell.border = BORDER_STYLE;
  });

  sorted.forEach((item, index) => {
    const rowNumber = index + 2;
    const kelasAwal = item.kelas ?? "";

    const row = sheet.addRow([
      index + 1,
      item.desa ?? "",
      item.kelompok ?? "",
      toCapitalEachWord(item.nama),
      normalizeAsalPeserta(item.asal_peserta),
      item.jenis_kelamin ?? "",
      item.tempat_lahir ?? "",
      item.tahun_lahir !== null ? item.tahun_lahir : "",
      item.no_hp == null ? "" : String(item.no_hp),
      item.pekerjaan ?? "",
      item.jenjang ?? "",
      {
        formula: getKelasFormula(rowNumber),
        result: getKelasFormulaResult(item.jenjang, kelasAwal),
      },
      item.alamat ?? "",
      kelasAwal,
    ]);

    row.height = 20;

    row.eachCell((cell, columnNumber) => {
      cell.font = {
        name: FONT_NAME,
        size: FONT_SIZE,
        bold: false,
      };

      cell.border = BORDER_STYLE;

      const leftAlignedColumns = [4, 13];

      setCellAlignment(
        cell,
        leftAlignedColumns.includes(columnNumber) ? "left" : "center",
      );
    });

    // Format tahun lahir.
    row.getCell(8).numFmt = "0";

    // Nomor HP harus berupa teks agar angka 0 di depan tidak hilang.
    row.getCell(9).numFmt = "@";

    // Warna teks untuk kelas hasil formula.
    row.getCell(12).font = {
      name: FONT_NAME,
      size: FONT_SIZE,
      bold: false,
      color: { argb: "FF287A50" },
    };
  });

  // Dropdown Asal Peserta.
  applyDataValidation(
    sheet,
    "E",
    ASAL_PESERTA_OPTIONS,
    "Asal Peserta",
    "Pilih Umum atau Pondok.",
  );

  // Dropdown Jenis Kelamin.
  applyDataValidation(
    sheet,
    "F",
    JENIS_KELAMIN_OPTIONS,
    "Jenis Kelamin",
    "Pilih Laki-laki atau Perempuan.",
  );

  // Dropdown Jenjang.
  applyDataValidation(
    sheet,
    "K",
    JENJANG_OPTIONS,
    "Jenjang Pendidikan",
    "Pilih jenjang pendidikan dari daftar yang tersedia.",
  );

  // Filter mencakup seluruh kolom yang ditampilkan.
  sheet.autoFilter = {
    from: "A1",
    to: `M${Math.max(sorted.length + 1, 1)}`,
  };

  // Proteksi formula dan kolom Kelas Awal.
  unlockEditableCells(sheet);

  await sheet.protect("", {
    selectLockedCells: false,
    selectUnlockedCells: true,
    autoFilter: true,
    sort: true,
  });

  const buffer = await workbook.xlsx.writeBuffer();

  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `Database Generus_${getTimestamp()}.xlsx`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
