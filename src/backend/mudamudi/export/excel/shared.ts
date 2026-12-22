import ExcelJS from "exceljs";
import type { Mudamudi } from "../../types";

import {
  ASAL_PESERTA_OPTIONS,
  DESA_OPTIONS,
  KELOMPOK_BY_DESA,
} from "../../constants";

export type ExportOptions = {
  data: Mudamudi[];
  adminDesa: string | null;
};

export const FONT_NAME = "Arial";
export const FONT_SIZE = 10;
export const VALIDATION_LAST_ROW = 1000;

export const BORDER_STYLE: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: "FFD9D9D9" } },
  bottom: { style: "thin", color: { argb: "FFD9D9D9" } },
  left: { style: "thin", color: { argb: "FFD9D9D9" } },
  right: { style: "thin", color: { argb: "FFD9D9D9" } },
};

export function getActiveScopedData(
  data: Mudamudi[],
  adminDesa: string | null,
): Mudamudi[] {
  const activeData = data.filter((item) => !item.deleted_at);

  if (adminDesa !== null) {
    return activeData.filter(
      (item) => item.asal_peserta === "Umum" && item.desa === adminDesa,
    );
  }

  return activeData;
}

export function getTimestamp(): string {
  const now = new Date();

  const pad = (value: number) => String(value).padStart(2, "0");

  const tanggal = `${now.getFullYear()}-${pad(
    now.getMonth() + 1,
  )}-${pad(now.getDate())}`;

  const jam = `${pad(now.getHours())}-${pad(now.getMinutes())}`;

  return `${tanggal}_${jam}`;
}

export function toCapitalEachWord(value: string | null | undefined): string {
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

export function setCellAlignment(
  cell: ExcelJS.Cell,
  horizontal: ExcelJS.Alignment["horizontal"] = "center",
): void {
  cell.alignment = {
    horizontal,
    vertical: "middle",
    wrapText: true,
  };
}

export function applyDataValidation(
  sheet: ExcelJS.Worksheet,
  column: string,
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

export function applyHeaderStyle(row: ExcelJS.Row): void {
  row.height = 30;

  row.eachCell((cell) => {
    cell.font = {
      name: FONT_NAME,
      size: FONT_SIZE,
      bold: true,
    };

    setCellAlignment(cell, "center");
    cell.border = BORDER_STYLE;
  });
}

export function applyDataRowStyle(
  row: ExcelJS.Row,
  leftAlignedColumns: number[] = [4],
): void {
  row.height = 20;

  row.eachCell((cell, columnNumber) => {
    cell.font = {
      name: FONT_NAME,
      size: FONT_SIZE,
      bold: false,
    };

    cell.border = BORDER_STYLE;

    setCellAlignment(
      cell,
      leftAlignedColumns.includes(columnNumber) ? "left" : "center",
    );
  });
}

export function applyCommonCellFormats(
  row: ExcelJS.Row,
  tahunLahirColumn: number,
  noHpColumn: number,
  kelasColumn: number,
): void {
  row.getCell(tahunLahirColumn).numFmt = "0";
  row.getCell(noHpColumn).numFmt = "@";

  row.getCell(kelasColumn).font = {
    name: FONT_NAME,
    size: FONT_SIZE,
    bold: false,
    color: { argb: "FF287A50" },
  };
}

export function unlockEditableCells(
  sheet: ExcelJS.Worksheet,
  columns: string[],
): void {
  for (let rowNumber = 2; rowNumber <= VALIDATION_LAST_ROW; rowNumber++) {
    columns.forEach((column) => {
      sheet.getCell(`${column}${rowNumber}`).protection = {
        locked: false,
      };
    });
  }
}

export async function downloadWorkbook(
  workbook: ExcelJS.Workbook,
  fileName: string,
): Promise<void> {
  const buffer = await workbook.xlsx.writeBuffer();

  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = fileName;

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function createDatabaseWorkbook(title: string): {
  workbook: ExcelJS.Workbook;
  sheet: ExcelJS.Worksheet;
} {
  const workbook = new ExcelJS.Workbook();

  workbook.creator = "GENARA";
  workbook.subject = title;
  workbook.title = title;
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

  return { workbook, sheet };
}

export async function applyWorksheetProtection(
  sheet: ExcelJS.Worksheet,
  lastColumn: string,
  editableColumns: string[],
  rowCount: number,
): Promise<void> {
  sheet.autoFilter = {
    from: "A1",
    to: `${lastColumn}${Math.max(rowCount + 1, 1)}`,
  };

  unlockEditableCells(sheet, editableColumns);

  await sheet.protect("", {
    selectLockedCells: false,
    selectUnlockedCells: true,
    autoFilter: true,
    sort: true,
  });
}
export function getDesaIndex(desa: string | null): number {
  if (!desa) return Number.MAX_SAFE_INTEGER;

  const index = (DESA_OPTIONS as readonly string[]).indexOf(desa);

  return index === -1 ? Number.MAX_SAFE_INTEGER : index;
}

export function getKelompokIndex(
  desa: string | null,
  kelompok: string | null,
): number {
  if (!desa || !kelompok) return Number.MAX_SAFE_INTEGER;

  const options = KELOMPOK_BY_DESA[desa as keyof typeof KELOMPOK_BY_DESA];

  if (!options) return Number.MAX_SAFE_INTEGER;

  const index = options.indexOf(kelompok as never);

  return index === -1 ? Number.MAX_SAFE_INTEGER : index;
}

export function sortUmumData(data: Mudamudi[]): Mudamudi[] {
  return [...data].sort((a, b) => {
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

export function sortPondokData(data: Mudamudi[]): Mudamudi[] {
  return [...data].sort((a, b) =>
    a.nama.localeCompare(b.nama, "id", {
      sensitivity: "base",
    }),
  );
}

export function normalizeAsalPeserta(value: string | null | undefined): string {
  if (!value?.trim()) return "Umum";

  const normalized = value.trim().toLocaleLowerCase("id-ID");

  return (
    ASAL_PESERTA_OPTIONS.find(
      (option) => option.toLocaleLowerCase("id-ID") === normalized,
    ) ?? "Umum"
  );
}
