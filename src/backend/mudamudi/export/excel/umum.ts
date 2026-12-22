import ExcelJS from "exceljs";
import type { Mudamudi } from "../../types";
import {
  JENJANG_BY_KELAS,
  JENIS_KELAMIN_OPTIONS,
  JENJANG_OPTIONS,
  calculateKelasFromJenjang,
} from "../../constants";

import {
  type ExportOptions,
  applyCommonCellFormats,
  applyDataRowStyle,
  applyDataValidation,
  applyHeaderStyle,
  applyWorksheetProtection,
  createDatabaseWorkbook,
  downloadWorkbook,
  getActiveScopedData,
  getTimestamp,
  sortUmumData,
  toCapitalEachWord,
} from "./shared";

const HEADER_SUPER_ADMIN = [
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

const HEADER_ADMIN_DESA = [
  "No",
  "Desa",
  "Kelompok",
  "Nama Lengkap",
  "Jenis Kelamin",
  "Tempat",
  "Tahun Lahir",
  "No HP",
  "Pekerjaan",
  "Jenjang",
  "Kelas",
  "Alamat",
] as const;

const JENJANG_KELAS_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(JENJANG_BY_KELAS).flatMap(([kelas, jenjangList]) =>
    jenjangList.map((jenjang) => [jenjang, kelas]),
  ),
);

function getKelasFormula(rowNumber: number, jenjangColumn: string): string {
  const jenjangCell = `${jenjangColumn}${rowNumber}`;
  const mappings = Object.entries(JENJANG_KELAS_MAP);

  let formula = '""';

  for (let index = mappings.length - 1; index >= 0; index--) {
    const [jenjang, kelas] = mappings[index];

    formula = `IF(${jenjangCell}="${jenjang}","${kelas}",${formula})`;
  }

  return `IF(${jenjangCell}="","",${formula})`;
}

function getKelasFormulaResult(
  jenjang: string | null | undefined,
  kelasAwal: string | null | undefined,
): string {
  if (!jenjang) return kelasAwal ?? "";

  return calculateKelasFromJenjang(jenjang) || kelasAwal || "";
}

export async function exportUmumExcel({
  data,
  adminDesa,
}: ExportOptions): Promise<void> {
  const isSuperAdmin = adminDesa === null;

  const scopedData = getActiveScopedData(data, adminDesa).filter(
    (item) => item.asal_peserta === "Umum",
  );

  if (scopedData.length === 0) {
    throw new Error("Tidak ada data Generus Umum yang dapat diekspor.");
  }

  const sorted = sortUmumData(scopedData);
  const { workbook, sheet } = createDatabaseWorkbook("Database Generus Umum");

  const columns = isSuperAdmin
    ? {
        jenjang: "K",
        kelas: "L",
        alamat: "M",
        jenisKelamin: "F",
        tempat: "G",
        tahunLahir: "H",
        noHp: "I",
      }
    : {
        jenjang: "J",
        kelas: "K",
        alamat: "L",
        jenisKelamin: "E",
        tempat: "F",
        tahunLahir: "G",
        noHp: "H",
      };

  sheet.columns = isSuperAdmin
    ? [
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
      ]
    : [
        { key: "no", width: 6 },
        { key: "desa", width: 16 },
        { key: "kelompok", width: 18 },
        { key: "nama", width: 30 },
        { key: "jenis_kelamin", width: 18 },
        { key: "tempat", width: 18 },
        { key: "tahun_lahir", width: 14 },
        { key: "no_hp", width: 18 },
        { key: "pekerjaan", width: 22 },
        { key: "jenjang", width: 16 },
        { key: "kelas", width: 18 },
        { key: "alamat", width: 38 },
      ];

  applyHeaderStyle(
    sheet.addRow([...(isSuperAdmin ? HEADER_SUPER_ADMIN : HEADER_ADMIN_DESA)]),
  );

  sorted.forEach((item, index) => {
    const rowNumber = index + 2;
    const kelasAwal = item.kelas ?? "";

    const values = [
      index + 1,
      item.desa ?? "",
      item.kelompok ?? "",
      toCapitalEachWord(item.nama),
    ];

    if (isSuperAdmin) {
      values.push("Umum");
    }

    values.push(
      item.jenis_kelamin ?? "",
      item.tempat_lahir ?? "",
      item.tahun_lahir !== null ? item.tahun_lahir : "",
      item.no_hp == null ? "" : String(item.no_hp),
      item.pekerjaan ?? "",
      item.jenjang ?? "",
    );

    const row = sheet.addRow([
      ...values,
      {
        formula: getKelasFormula(rowNumber, columns.jenjang),
        result: getKelasFormulaResult(item.jenjang, kelasAwal),
      },
      item.alamat ?? "",
    ]);

    applyDataRowStyle(row, [4, isSuperAdmin ? 13 : 12]);

    applyCommonCellFormats(
      row,
      isSuperAdmin ? 8 : 7,
      isSuperAdmin ? 9 : 8,
      isSuperAdmin ? 12 : 11,
    );
  });

  applyDataValidation(
    sheet,
    columns.jenisKelamin,
    JENIS_KELAMIN_OPTIONS,
    "Jenis Kelamin",
    "Pilih Laki-laki atau Perempuan.",
  );

  applyDataValidation(
    sheet,
    columns.jenjang,
    JENJANG_OPTIONS,
    "Jenjang Pendidikan",
    "Pilih jenjang pendidikan peserta Umum.",
  );

  await applyWorksheetProtection(
    sheet,
    columns.alamat,
    isSuperAdmin
      ? ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M"]
      : ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"],
    sorted.length,
  );

  await downloadWorkbook(
    workbook,
    `Database Generus Umum_${getTimestamp()}.xlsx`,
  );
}
