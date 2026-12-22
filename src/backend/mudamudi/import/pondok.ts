import { JENIS_KELAMIN_OPTIONS, PONDOK_KELAS_OPTIONS } from "../constants";

import {
  buildHeaderMap,
  createEmptyImportRow,
  emptyToNull,
  findOption,
  getPresentFields,
  getValue,
  isValidPhone,
  normalizePhone,
  parseYear,
  readImportFile,
  validateHeaders,
  type ImportField,
  type ImportParseResult,
  type ImportRow,
} from "./shared";

const REQUIRED_HEADERS = [
  "NO",
  "NAMA LENGKAP",
  "JENIS KELAMIN",
  "KELAS",
] as const;

const HEADER_TO_FIELD: Record<string, ImportField> = {
  "NAMA LENGKAP": "nama",
  "ASAL PESERTA": "asal_peserta",
  "JENIS KELAMIN": "jenis_kelamin",
  TEMPAT: "tempat_lahir",
  "TAHUN LAHIR": "tahun_lahir",
  "NO HP": "no_hp",
  PEKERJAAN: "pekerjaan",
  KELAS: "kelas",
  ALAMAT: "alamat",
};

function normalizeJenisKelamin(value: string): string {
  return findOption(value, JENIS_KELAMIN_OPTIONS);
}

function normalizeKelas(value: string): string {
  return findOption(value, PONDOK_KELAS_OPTIONS);
}

function createIdentityKey(row: ImportRow): string {
  return [
    row.nama.trim().toLowerCase().replace(/\s+/g, " "),
    row.kelas.trim().toLowerCase().replace(/\s+/g, " "),
  ].join("|");
}

export async function parseImportPondok(
  file: File,
): Promise<ImportParseResult> {
  const raw = await readImportFile(file);
  const headerMap = buildHeaderMap(raw.headers);

  validateHeaders(headerMap, REQUIRED_HEADERS, "Pondok");

  const presentFields = getPresentFields(headerMap, HEADER_TO_FIELD);

  const data: ImportRow[] = [];
  const errors: ImportParseResult["errors"] = [];
  const warnings: ImportParseResult["warnings"] = [];
  const seenKeys = new Set<string>();

  raw.rows.forEach((row, index) => {
    if (row.every((value) => !String(value ?? "").trim())) {
      return;
    }

    const rowNumber = index + 2;

    const nama = getValue(row, headerMap, "NAMA LENGKAP");
    const jenisKelaminInput = getValue(row, headerMap, "JENIS KELAMIN");
    const kelasInput = getValue(row, headerMap, "KELAS");

    const jenisKelamin = normalizeJenisKelamin(jenisKelaminInput);
    const kelas = normalizeKelas(kelasInput);

    const rowErrors: string[] = [];
    const rowWarnings: string[] = [];

    if (!nama) {
      rowErrors.push("Nama Lengkap wajib diisi.");
    } else if (/\d/.test(nama)) {
      rowErrors.push("Nama Lengkap tidak boleh mengandung angka.");
    }

    if (!jenisKelaminInput) {
      rowErrors.push("Jenis Kelamin wajib diisi.");
    } else if (!jenisKelamin) {
      rowErrors.push("Jenis Kelamin tidak valid.");
    }

    if (!kelasInput) {
      rowErrors.push("Kelas Pondok wajib diisi.");
    } else if (!kelas) {
      rowErrors.push(
        "Kelas Pondok tidak valid. Gunakan Pelajar atau Usia Nikah.",
      );
    }

    const asalPesertaInput = getValue(row, headerMap, "ASAL PESERTA");

    const asalPeserta = asalPesertaInput.trim() || "Pondok";

    if (asalPeserta !== "Pondok") {
      rowErrors.push("Asal Peserta pada file Import Pondok harus Pondok.");
    }

    if (rowErrors.length > 0) {
      errors.push({
        rowNumber,
        message: rowErrors.join("; "),
      });

      return;
    }

    const tempatLahir = getValue(row, headerMap, "TEMPAT");
    const tahunLahirInput = getValue(row, headerMap, "TAHUN LAHIR");
    const noHpInput = getValue(row, headerMap, "NO HP");
    const pekerjaan = getValue(row, headerMap, "PEKERJAAN");
    const alamat = getValue(row, headerMap, "ALAMAT");

    let tahunLahir: number | null = null;
    let noHp: string | null = null;

    if (!tempatLahir) {
      rowWarnings.push("Tempat kosong.");
    }

    if (!tahunLahirInput) {
      rowWarnings.push("Tahun Lahir kosong.");
    } else {
      tahunLahir = parseYear(tahunLahirInput);

      if (tahunLahir === null) {
        rowWarnings.push("Tahun Lahir tidak valid.");
      }
    }

    if (!noHpInput) {
      rowWarnings.push("No HP kosong.");
    } else if (!isValidPhone(noHpInput)) {
      rowWarnings.push("Format No HP tidak valid.");
    } else {
      noHp = normalizePhone(noHpInput);
    }

    if (!pekerjaan) {
      rowWarnings.push("Pekerjaan kosong.");
    }

    if (!alamat) {
      rowWarnings.push("Alamat kosong.");
    }

    const importRow = createEmptyImportRow({
      nama,
      desa: "",
      kelompok: "",
      asal_peserta: "Pondok",
      jenis_kelamin: jenisKelamin,
      tempat_lahir: emptyToNull(tempatLahir),
      tahun_lahir: tahunLahir,
      no_hp: noHp,
      pekerjaan: emptyToNull(pekerjaan),
      jenjang: "",
      kelas,
      alamat: emptyToNull(alamat),
      presentFields,
    });

    const key = createIdentityKey(importRow);

    if (seenKeys.has(key)) {
      errors.push({
        rowNumber,
        message: "Data Pondok duplikat berdasarkan Nama Lengkap dan Kelas.",
      });

      return;
    }

    seenKeys.add(key);
    data.push(importRow);

    warnings.push(
      ...rowWarnings.map((message) => ({
        rowNumber,
        message,
      })),
    );
  });

  return {
    data,
    errors,
    warnings,
  };
}
