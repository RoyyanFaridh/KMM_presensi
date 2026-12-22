import type { Mudamudi } from "../../types";
import { JENIS_KELAMIN_OPTIONS, PONDOK_KELAS_OPTIONS } from "../../constants";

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
  sortPondokData,
  toCapitalEachWord,
} from "./shared";

const HEADER = [
  "No",
  "Nama Lengkap",
  "Asal Peserta",
  "Jenis Kelamin",
  "Tempat",
  "Tahun Lahir",
  "No HP",
  "Pekerjaan",
  "Kelas",
  "Alamat",
] as const;

export async function exportPondokExcel({
  data,
  adminDesa,
}: ExportOptions): Promise<void> {
  // Pondok hanya dapat diekspor oleh admin daerah.
  if (adminDesa !== null) {
    throw new Error("Anda tidak memiliki akses untuk mengekspor data Pondok.");
  }

  const scopedData = getActiveScopedData(data, adminDesa).filter(
    (item) => item.asal_peserta === "Pondok",
  );

  if (scopedData.length === 0) {
    throw new Error("Tidak ada data Pondok yang dapat diekspor.");
  }

  const sorted = sortPondokData(scopedData);
  const { workbook, sheet } = createDatabaseWorkbook("Database Generus Pondok");

  sheet.columns = [
    { key: "no", width: 6 },
    { key: "nama", width: 30 },
    { key: "asal_peserta", width: 16 },
    { key: "jenis_kelamin", width: 18 },
    { key: "tempat", width: 18 },
    { key: "tahun_lahir", width: 14 },
    { key: "no_hp", width: 18 },
    { key: "pekerjaan", width: 22 },
    { key: "kelas", width: 18 },
    { key: "alamat", width: 38 },
  ];

  applyHeaderStyle(sheet.addRow([...HEADER]));

  sorted.forEach((item, index) => {
    const row = sheet.addRow([
      index + 1,
      toCapitalEachWord(item.nama),
      "Pondok",
      item.jenis_kelamin ?? "",
      item.tempat_lahir ?? "",
      item.tahun_lahir !== null ? item.tahun_lahir : "",
      item.no_hp == null ? "" : String(item.no_hp),
      item.pekerjaan ?? "",
      item.kelas ?? "",
      item.alamat ?? "",
    ]);

    applyDataRowStyle(row, [2, 10]);
    applyCommonCellFormats(row, 6, 7, 9);
  });

  applyDataValidation(
    sheet,
    "D",
    JENIS_KELAMIN_OPTIONS,
    "Jenis Kelamin",
    "Pilih Laki-laki atau Perempuan.",
  );

  applyDataValidation(
    sheet,
    "I",
    PONDOK_KELAS_OPTIONS,
    "Kelas Pondok",
    "Pilih Pelajar atau Usia Nikah.",
  );

  await applyWorksheetProtection(
    sheet,
    "J",
    ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"],
    sorted.length,
  );

  await downloadWorkbook(
    workbook,
    `Database Generus Pondok_${getTimestamp()}.xlsx`,
  );
}
