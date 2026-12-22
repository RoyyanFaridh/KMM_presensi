import {
  DESA_OPTIONS,
  KELOMPOK_BY_DESA,
  JENIS_KELAMIN_OPTIONS,
  JENJANG_OPTIONS,
  calculateKelasFromJenjang,
} from "../constants";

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
  "DESA",
  "KELOMPOK",
  "NAMA LENGKAP",
  "JENIS KELAMIN",
  "JENJANG",
] as const;

const HEADER_TO_FIELD: Record<string, ImportField> = {
  DESA: "desa",
  KELOMPOK: "kelompok",
  "NAMA LENGKAP": "nama",
  "ASAL PESERTA": "asal_peserta",
  "JENIS KELAMIN": "jenis_kelamin",
  TEMPAT: "tempat_lahir",
  "TAHUN LAHIR": "tahun_lahir",
  "NO HP": "no_hp",
  PEKERJAAN: "pekerjaan",
  JENJANG: "jenjang",
  ALAMAT: "alamat",
};

type ParseImportUmumOptions = {
  isSuperAdmin?: boolean;
};

function normalizeDesa(value: string): string {
  return findOption(value, DESA_OPTIONS);
}

function normalizeKelompok(desa: string, kelompok: string): string {
  const options = KELOMPOK_BY_DESA[desa as keyof typeof KELOMPOK_BY_DESA];

  if (!options) return "";

  return findOption(kelompok, options);
}

function normalizeJenisKelamin(value: string): string {
  return findOption(value, JENIS_KELAMIN_OPTIONS);
}

function normalizeJenjang(value: string): string {
  return findOption(value, JENJANG_OPTIONS);
}

function createIdentityKey(row: ImportRow): string {
  return [
    row.nama.trim().toLowerCase().replace(/\s+/g, " "),
    row.desa.trim().toLowerCase().replace(/\s+/g, " "),
    row.kelompok.trim().toLowerCase().replace(/\s+/g, " "),
    row.kelas.trim().toLowerCase().replace(/\s+/g, " "),
  ].join("|");
}

export async function parseImportUmum(
  file: File,
  options: ParseImportUmumOptions = {},
): Promise<ImportParseResult> {
  const isSuperAdmin = options.isSuperAdmin ?? true;

  const raw = await readImportFile(file);
  const headerMap = buildHeaderMap(raw.headers);

  validateHeaders(headerMap, REQUIRED_HEADERS, "Umum");

  const headerFields = isSuperAdmin
    ? HEADER_TO_FIELD
    : Object.fromEntries(
        Object.entries(HEADER_TO_FIELD).filter(
          ([header]) => header !== "ASAL PESERTA",
        ),
      );

  const presentFields = getPresentFields(headerMap, headerFields);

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
    const desaInput = getValue(row, headerMap, "DESA");
    const kelompokInput = getValue(row, headerMap, "KELOMPOK");
    const jenisKelaminInput = getValue(row, headerMap, "JENIS KELAMIN");
    const jenjangInput = getValue(row, headerMap, "JENJANG");

    const desa = normalizeDesa(desaInput);
    const kelompok = normalizeKelompok(desa, kelompokInput);
    const jenisKelamin = normalizeJenisKelamin(jenisKelaminInput);
    const jenjang = normalizeJenjang(jenjangInput);

    const rowErrors: string[] = [];
    const rowWarnings: string[] = [];

    if (!nama) {
      rowErrors.push("Nama Lengkap wajib diisi.");
    } else if (/\d/.test(nama)) {
      rowErrors.push("Nama Lengkap tidak boleh mengandung angka.");
    }

    if (!desaInput) {
      rowErrors.push("Desa wajib diisi.");
    } else if (!desa) {
      rowErrors.push("Desa tidak valid.");
    }

    if (!kelompokInput) {
      rowErrors.push("Kelompok wajib diisi.");
    } else if (!desa || !kelompok) {
      rowErrors.push("Kelompok tidak sesuai dengan desa.");
    }

    if (!jenisKelaminInput) {
      rowErrors.push("Jenis Kelamin wajib diisi.");
    } else if (!jenisKelamin) {
      rowErrors.push("Jenis Kelamin tidak valid.");
    }

    if (!jenjangInput) {
      rowErrors.push("Jenjang wajib diisi.");
    } else if (!jenjang) {
      rowErrors.push("Jenjang tidak valid.");
    }

    const asalPesertaInput = isSuperAdmin
      ? getValue(row, headerMap, "ASAL PESERTA")
      : "";

    const asalPeserta = isSuperAdmin
      ? asalPesertaInput.trim() || "Umum"
      : "Umum";

    if (isSuperAdmin && asalPeserta !== "Umum") {
      rowErrors.push("Asal Peserta pada file Import Umum harus Umum.");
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
      desa,
      kelompok,
      asal_peserta: "Umum",
      jenis_kelamin: jenisKelamin,
      tempat_lahir: emptyToNull(tempatLahir),
      tahun_lahir: tahunLahir,
      no_hp: noHp,
      pekerjaan: emptyToNull(pekerjaan),
      jenjang,
      kelas: calculateKelasFromJenjang(jenjang),
      alamat: emptyToNull(alamat),
      presentFields,
    });

    const key = createIdentityKey(importRow);

    if (seenKeys.has(key)) {
      errors.push({
        rowNumber,
        message:
          "Data Umum duplikat berdasarkan Nama Lengkap, Desa, Kelompok, dan Kelas.",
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
