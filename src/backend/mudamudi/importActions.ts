"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "../supabase/server";
import { requireAdmin } from "../auth/admin";
import { toTitleCase } from "./format";

import {
  ASAL_PESERTA_OPTIONS,
  DESA_OPTIONS,
  KELOMPOK_BY_DESA,
  JENIS_KELAMIN_OPTIONS,
  JENJANG_OPTIONS,
  PONDOK_KELAS_OPTIONS,
  calculateKelasFromJenjang,
} from "./constants";

import { parseImportUmum } from "./import/umum";

import { parseImportPondok } from "./import/pondok";

import type {
  ImportRow,
  ImportWarning,
  ImportParseResult,
} from "./import/shared";

type ImportMode = "Umum" | "Pondok";

type ActionResult = {
  success?: boolean;
  error?: string;
};

export type ImportPreviewResult = {
  success: boolean;
  error?: string;
  data: ImportRow[];
  errors: Array<{
    rowNumber: number;
    message: string;
  }>;
  warnings: ImportWarning[];
  newCount: number;
  updateCount: number;
  reviewCount: number;
};

type ImportResult = ActionResult & {
  imported?: number;
  updated?: number;
  skipped?: number;
  warnings?: ImportWarning[];
};

type ExistingImportRecord = {
  id: number;
  nama: string;
  desa: string | null;
  kelompok: string | null;
  kelas: string | null;
  asal_peserta: string | null;
  deleted_at: string | null;
};

type ImportIdentity = {
  nama: string;
  desa?: string | null;
  kelompok?: string | null;
  kelas?: string | null;
  asalPeserta: string;
};

type ImportContext = {
  mode: ImportMode;
  adminDesa: string | null;
  isSuperAdmin: boolean;
};

function normalizeForCompare(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

function getAsalPeserta(row: ImportRow): string {
  return String(row.asal_peserta ?? "Umum").trim() || "Umum";
}

/**
 * Mode import wajib dikirim dari frontend.
 */
function getImportMode(formData: FormData): ImportMode | null {
  const value = String(formData.get("asal_peserta") ?? "").trim();

  if (value === "Umum" || value === "Pondok") {
    return value;
  }

  return null;
}

/**
 * Memeriksa apakah kolom Asal Peserta tersedia
 * dan nilainya benar-benar diisi pada file import.
 */
function hasExplicitAsalPeserta(row: ImportRow): boolean {
  const hasColumn = (row.presentFields ?? []).some(
    (field) => field === "asal_peserta",
  );

  const value = String(row.asal_peserta ?? "").trim();

  return hasColumn && value.length > 0;
}

/**
 * Mode import menjadi sumber utama asal peserta.
 *
 * Jika kolom Asal Peserta tidak tersedia atau kosong,
 * gunakan mode yang dipilih pada frontend.
 *
 * Jika kolom diisi, pertahankan nilainya agar dapat
 * divalidasi terhadap mode import.
 */
function applyImportMode(row: ImportRow, mode: ImportMode): ImportRow {
  if (hasExplicitAsalPeserta(row)) {
    return row;
  }

  return {
    ...row,
    asal_peserta: mode,
  };
}

/**
 * Memilih parser berdasarkan mode import.
 */
async function parseByImportMode(
  file: File,
  mode: ImportMode,
): Promise<ImportParseResult> {
  if (mode === "Pondok") {
    return parseImportPondok(file);
  }

  return parseImportUmum(file);
}

function getImportContextError(
  mode: ImportMode | null,
  isSuperAdmin: boolean,
  adminDesa: string | null,
): string | null {
  if (!mode) {
    return (
      "Mode import tidak valid. " +
      "Silakan pilih Import Generus atau Import Pondok."
    );
  }

  if (!isSuperAdmin && !adminDesa) {
    return "Desa admin tidak valid.";
  }

  if (mode === "Pondok" && !isSuperAdmin) {
    return "Import data Pondok hanya dapat dilakukan oleh admin daerah.";
  }

  return null;
}

function isValidDesa(desa: string): boolean {
  return DESA_OPTIONS.includes(desa as (typeof DESA_OPTIONS)[number]);
}

function isValidKelompok(desa: string, kelompok: string): boolean {
  if (!isValidDesa(desa)) {
    return false;
  }

  const options = KELOMPOK_BY_DESA[desa as keyof typeof KELOMPOK_BY_DESA];

  return options.includes(kelompok as never);
}

function isValidAsalPeserta(asalPeserta: string): boolean {
  return ASAL_PESERTA_OPTIONS.includes(
    asalPeserta as (typeof ASAL_PESERTA_OPTIONS)[number],
  );
}

function isValidJenisKelamin(jenisKelamin: string): boolean {
  return JENIS_KELAMIN_OPTIONS.includes(
    jenisKelamin as (typeof JENIS_KELAMIN_OPTIONS)[number],
  );
}

function isValidJenjang(jenjang: string): boolean {
  return JENJANG_OPTIONS.includes(jenjang as (typeof JENJANG_OPTIONS)[number]);
}

function isValidKelasPondok(kelas: string): boolean {
  return PONDOK_KELAS_OPTIONS.includes(
    kelas as (typeof PONDOK_KELAS_OPTIONS)[number],
  );
}

/**
 * Identitas data:
 *
 * Pondok:
 * asal peserta + nama + kelas
 *
 * Umum:
 * asal peserta + nama + desa + kelompok + kelas
 */
function createIdentityKey(row: ImportIdentity): string {
  if (row.asalPeserta === "Pondok") {
    return [
      "Pondok",
      normalizeForCompare(row.nama),
      normalizeForCompare(row.kelas),
    ].join("|");
  }

  return [
    "Umum",
    normalizeForCompare(row.nama),
    normalizeForCompare(row.desa),
    normalizeForCompare(row.kelompok),
    normalizeForCompare(row.kelas),
  ].join("|");
}

function getRowIdentity(row: ImportRow): ImportIdentity {
  const asalPeserta = getAsalPeserta(row);

  return {
    nama: row.nama,
    asalPeserta,
    desa: asalPeserta === "Pondok" ? null : row.desa,
    kelompok: asalPeserta === "Pondok" ? null : row.kelompok,
    kelas: row.kelas,
  };
}

function getRecordIdentity(record: ExistingImportRecord): ImportIdentity {
  return {
    nama: record.nama,
    asalPeserta: record.asal_peserta ?? "Umum",
    desa: record.desa,
    kelompok: record.kelompok,
    kelas: record.kelas,
  };
}

function createEmptyPreview(error: string): ImportPreviewResult {
  return {
    success: false,
    error,
    data: [],
    errors: [],
    warnings: [],
    newCount: 0,
    updateCount: 0,
    reviewCount: 0,
  };
}

/**
 * Validasi setiap baris berdasarkan mode import.
 */
function validateImportRow(
  row: ImportRow,
  context: ImportContext,
): string | null {
  const asalPeserta = getAsalPeserta(row);
  const nama = String(row.nama ?? "").trim();

  if (!nama) {
    return "Nama wajib diisi.";
  }

  if (/\d/.test(nama)) {
    return `Nama "${nama}" tidak boleh mengandung angka.`;
  }

  if (!isValidAsalPeserta(asalPeserta)) {
    return `Asal peserta untuk "${nama}" ` + "harus Umum atau Pondok.";
  }

  if (asalPeserta !== context.mode) {
    return (
      `Data "${nama}" memiliki asal peserta ` +
      `"${asalPeserta}", sedangkan mode import yang ` +
      `dipilih adalah "${context.mode}".`
    );
  }

  const jenisKelamin = String(row.jenis_kelamin ?? "").trim();

  if (!isValidJenisKelamin(jenisKelamin)) {
    return `Jenis kelamin untuk "${nama}" tidak valid.`;
  }

  /**
   * Validasi khusus Pondok.
   */
  if (context.mode === "Pondok") {
    if (!context.isSuperAdmin) {
      return (
        `Data Pondok "${nama}" hanya dapat diimpor ` + "oleh admin daerah."
      );
    }

    const kelas = String(row.kelas ?? "").trim();

    if (!isValidKelasPondok(kelas)) {
      return `Kelas Pondok untuk "${nama}" ` + "wajib Pelajar atau Usia Nikah.";
    }

    return null;
  }

  /**
   * Validasi khusus Umum.
   */
  const desa = String(row.desa ?? "").trim();
  const kelompok = String(row.kelompok ?? "").trim();
  const jenjang = String(row.jenjang ?? "").trim();

  if (!isValidDesa(desa)) {
    return `Desa untuk "${nama}" tidak valid.`;
  }

  if (!isValidKelompok(desa, kelompok)) {
    return `Kelompok untuk "${nama}" ` + `tidak sesuai dengan desa ${desa}.`;
  }

  if (!isValidJenjang(jenjang)) {
    return (
      `Jenjang untuk "${nama}" ` + "wajib diisi dengan nilai yang tersedia."
    );
  }

  if (!context.isSuperAdmin && desa !== context.adminDesa) {
    return (
      `Desa harus ${context.adminDesa}. ` +
      `Data "${nama}" tidak dapat diproses ` +
      "oleh admin desa ini."
    );
  }

  return null;
}

/**
 * Mengubah baris import menjadi payload database.
 */
function mapImportRow(row: ImportRow) {
  const asalPeserta = getAsalPeserta(row);
  const isPondok = asalPeserta === "Pondok";

  const jenjang = isPondok ? null : String(row.jenjang ?? "").trim();

  const kelas = isPondok
    ? String(row.kelas ?? "").trim()
    : calculateKelasFromJenjang(jenjang ?? "");

  return {
    nama: toTitleCase(String(row.nama ?? "").trim()),
    desa: isPondok ? null : String(row.desa ?? "").trim(),
    kelompok: isPondok ? null : String(row.kelompok ?? "").trim(),
    asal_peserta: asalPeserta,
    jenis_kelamin: String(row.jenis_kelamin ?? "").trim(),
    jenjang,
    tempat_lahir: String(row.tempat_lahir ?? "").trim() || null,
    tahun_lahir: row.tahun_lahir ?? null,
    no_hp: String(row.no_hp ?? "").trim() || null,
    pekerjaan: String(row.pekerjaan ?? "").trim() || null,
    kelas,
    alamat: String(row.alamat ?? "").trim() || null,
  };
}

/**
 * Payload update hanya mengubah kolom opsional
 * apabila kolom tersebut tersedia pada file import.
 *
 * Identitas utama tetap diperbarui.
 */
function mapImportUpdate(row: ImportRow): Record<string, unknown> {
  const mapped = mapImportRow(row);

  const payload: Record<string, unknown> = {
    nama: mapped.nama,
    desa: mapped.desa,
    kelompok: mapped.kelompok,
    asal_peserta: mapped.asal_peserta,
    jenjang: mapped.jenjang,
    kelas: mapped.kelas,
  };

  const optionalFields = [
    "jenis_kelamin",
    "tempat_lahir",
    "tahun_lahir",
    "no_hp",
    "pekerjaan",
    "alamat",
  ] as const;

  for (const field of row.presentFields ?? []) {
    if (
      optionalFields.includes(field as (typeof optionalFields)[number]) &&
      Object.prototype.hasOwnProperty.call(mapped, field)
    ) {
      payload[field] = mapped[field as keyof typeof mapped];
    }
  }

  return payload;
}

/**
 * Mengambil seluruh data existing yang relevan.
 *
 * Admin desa hanya dapat memeriksa data di desanya.
 * Admin daerah dapat memeriksa seluruh data.
 */
async function getExistingImportRecords(
  adminDesa: string | null,
  isSuperAdmin: boolean,
): Promise<{
  data: ExistingImportRecord[] | null;
  error: string | null;
}> {
  const supabase = await createClient();

  let query = supabase
    .from("mudamudi")
    .select("id, nama, desa, kelompok, kelas, asal_peserta, deleted_at");

  if (!isSuperAdmin) {
    if (!adminDesa) {
      return {
        data: null,
        error: "Desa admin tidak valid.",
      };
    }

    query = query.eq("desa", adminDesa);
  }

  const { data, error } = await query;

  if (error) {
    console.error("getExistingImportRecords error:", error);

    return {
      data: null,
      error: "Gagal memeriksa data Muda-Mudi yang sudah terdaftar.",
    };
  }

  return {
    data: (data ?? []) as ExistingImportRecord[],
    error: null,
  };
}

/**
 * Mengelompokkan data existing berdasarkan identitas.
 */
function groupExistingByIdentity(
  records: ExistingImportRecord[],
): Map<string, ExistingImportRecord[]> {
  const grouped = new Map<string, ExistingImportRecord[]>();

  for (const record of records) {
    const key = createIdentityKey(getRecordIdentity(record));

    const matches = grouped.get(key) ?? [];

    matches.push(record);
    grouped.set(key, matches);
  }

  return grouped;
}

function isSupportedImportFile(file: File): boolean {
  const fileName = file.name.toLowerCase();

  return fileName.endsWith(".xlsx") || fileName.endsWith(".csv");
}

function getInvalidFileMessage(): string {
  return "Format file harus .xlsx atau .csv.";
}

function getInvalidRows(
  rows: ImportRow[],
  context: ImportContext,
): Array<{
  row: ImportRow;
  error: string;
}> {
  return rows
    .map((row) => ({
      row,
      error: validateImportRow(row, context),
    }))
    .filter(
      (
        item,
      ): item is {
        row: ImportRow;
        error: string;
      } => item.error !== null,
    );
}

/**
 * PREVIEW IMPORT
 *
 * Membaca file sesuai mode, memvalidasi baris,
 * dan menghitung data baru serta data yang diperbarui.
 */
export async function previewImportMudamudi(
  formData: FormData,
): Promise<ImportPreviewResult> {
  const { desa: adminDesa, isSuperAdmin } = await requireAdmin();

  const mode = getImportMode(formData);

  const contextError = getImportContextError(mode, isSuperAdmin, adminDesa);

  if (contextError) {
    return createEmptyPreview(contextError);
  }

  const file = formData.get("file");

  if (!(file instanceof File)) {
    return createEmptyPreview("File Excel belum dipilih.");
  }

  if (!isSupportedImportFile(file)) {
    return createEmptyPreview(getInvalidFileMessage());
  }

  const context: ImportContext = {
    mode: mode!,
    adminDesa,
    isSuperAdmin,
  };

  try {
    const result = await parseByImportMode(file, context.mode);

    const errors = [...result.errors];

    const rows = result.data.map((row) => applyImportMode(row, context.mode));

    const validRows: ImportRow[] = [];

    for (const row of rows) {
      const rowError = validateImportRow(row, context);

      if (rowError) {
        errors.push({
          rowNumber: 0,
          message: rowError,
        });

        continue;
      }

      validRows.push(row);
    }

    const existingResult = await getExistingImportRecords(
      adminDesa,
      isSuperAdmin,
    );

    if (existingResult.error || !existingResult.data) {
      return {
        ...createEmptyPreview(
          existingResult.error ?? "Gagal memeriksa data yang sudah terdaftar.",
        ),
        errors,
        warnings: result.warnings,
        reviewCount: errors.length,
      };
    }

    const existingByIdentity = groupExistingByIdentity(existingResult.data);

    const importableRows: ImportRow[] = [];
    const seenImportKeys = new Set<string>();

    let newCount = 0;
    let updateCount = 0;

    for (const row of validRows) {
      const key = createIdentityKey(getRowIdentity(row));

      if (seenImportKeys.has(key)) {
        errors.push({
          rowNumber: 0,
          message:
            `Data "${row.nama}" muncul lebih dari satu ` +
            "kali dalam file Excel.",
        });

        continue;
      }

      seenImportKeys.add(key);

      const matches = existingByIdentity.get(key) ?? [];

      if (matches.length > 1) {
        errors.push({
          rowNumber: 0,
          message:
            `Data "${row.nama}" cocok dengan lebih dari ` +
            "satu data yang sudah terdaftar. " +
            "Periksa data tersebut secara manual.",
        });

        continue;
      }

      if (matches.length === 1 && matches[0].deleted_at) {
        errors.push({
          rowNumber: 0,
          message:
            `Data "${row.nama}" pernah dihapus. ` +
            "Pulihkan melalui Riwayat Aktivitas " +
            "sebelum melakukan import.",
        });

        continue;
      }

      if (matches.length === 1) {
        updateCount++;
      } else {
        newCount++;
      }

      importableRows.push(row);
    }

    return {
      success: true,
      data: importableRows,
      errors,
      warnings: result.warnings,
      newCount,
      updateCount,
      reviewCount: errors.length,
    };
  } catch (error) {
    console.error("previewImportMudamudi error:", error);

    return createEmptyPreview(
      error instanceof Error ? error.message : "Gagal membaca file Excel.",
    );
  }
}

/**
 * IMPORT DATA
 *
 * Seluruh baris divalidasi sebelum database diubah.
 * Setelah itu data existing diperbarui dan data baru
 * dimasukkan secara bertahap.
 */
export async function importMudamudi(
  formData: FormData,
): Promise<ImportResult> {
  const { desa: adminDesa, isSuperAdmin } = await requireAdmin();

  const mode = getImportMode(formData);

  const contextError = getImportContextError(mode, isSuperAdmin, adminDesa);

  if (contextError) {
    return {
      error: contextError,
      imported: 0,
      updated: 0,
      skipped: 0,
    };
  }

  const file = formData.get("file");

  if (!(file instanceof File)) {
    return {
      error: "File Excel belum dipilih.",
    };
  }

  if (!isSupportedImportFile(file)) {
    return {
      error: getInvalidFileMessage(),
    };
  }

  const context: ImportContext = {
    mode: mode!,
    adminDesa,
    isSuperAdmin,
  };

  const supabase = await createClient();

  try {
    const result = await parseByImportMode(file, context.mode);

    if (result.data.length === 0) {
      if (result.errors.length > 0) {
        return {
          error:
            "Tidak ada data yang dapat diimpor. " +
            "Semua baris memiliki masalah pada kolom wajib " +
            "atau duplikat dalam file.",
          imported: 0,
          updated: 0,
          skipped: result.errors.length,
          warnings: result.warnings,
        };
      }

      return {
        error: "Tidak ada data yang dapat diimpor.",
        imported: 0,
        updated: 0,
        skipped: 0,
        warnings: result.warnings,
      };
    }

    const rows = result.data.map((row) => applyImportMode(row, context.mode));

    /**
     * Seluruh baris divalidasi sebelum database diubah.
     */
    const invalidRows = getInvalidRows(rows, context);

    if (invalidRows.length > 0) {
      return {
        error:
          `Import ${context.mode} dibatalkan karena ` +
          "terdapat data dengan asal peserta, lokasi, " +
          "jenis kelamin, jenjang, atau kelas yang tidak sesuai. " +
          "Periksa kembali file Excel.",
        imported: 0,
        updated: 0,
        skipped: invalidRows.length + result.errors.length,
        warnings: result.warnings,
      };
    }

    const existingResult = await getExistingImportRecords(
      adminDesa,
      isSuperAdmin,
    );

    if (existingResult.error || !existingResult.data) {
      return {
        error:
          existingResult.error ??
          "Gagal memeriksa data Muda-Mudi yang sudah terdaftar.",
        imported: 0,
        updated: 0,
        skipped: result.errors.length,
        warnings: result.warnings,
      };
    }

    const existingByIdentity = groupExistingByIdentity(existingResult.data);

    const rowsToInsert: ReturnType<typeof mapImportRow>[] = [];

    const rowsToUpdate: Array<{
      id: number;
      payload: Record<string, unknown>;
    }> = [];

    const seenImportKeys = new Set<string>();

    let ambiguousCount = 0;
    let duplicateImportCount = 0;

    for (const row of rows) {
      const key = createIdentityKey(getRowIdentity(row));

      if (seenImportKeys.has(key)) {
        duplicateImportCount++;
        continue;
      }

      seenImportKeys.add(key);

      const matches = existingByIdentity.get(key) ?? [];

      if (matches.length > 1) {
        ambiguousCount++;
        continue;
      }

      if (matches.length === 1 && matches[0].deleted_at) {
        ambiguousCount++;
        continue;
      }

      if (matches.length === 1) {
        rowsToUpdate.push({
          id: matches[0].id,
          payload: mapImportUpdate(row),
        });

        continue;
      }

      rowsToInsert.push(mapImportRow(row));
    }

    const skipped =
      result.errors.length + ambiguousCount + duplicateImportCount;

    if (rowsToInsert.length === 0 && rowsToUpdate.length === 0) {
      return {
        error:
          "Tidak ada data yang dapat diproses. " +
          "Sebagian data mungkin pernah dihapus, ambigu, " +
          "duplikat dalam file, atau tidak dapat dicocokkan.",
        imported: 0,
        updated: 0,
        skipped,
        warnings: result.warnings,
      };
    }

    let imported = 0;
    let updated = 0;

    /**
     * UPDATE DATA EXISTING
     *
     * Admin desa tetap dibatasi berdasarkan desa.
     */
    for (const item of rowsToUpdate) {
      let updateQuery = supabase
        .from("mudamudi")
        .update(item.payload)
        .eq("id", item.id)
        .is("deleted_at", null);

      if (!isSuperAdmin) {
        updateQuery = updateQuery.eq("desa", adminDesa);
      }

      const { data, error } = await updateQuery.select("id").maybeSingle();

      if (error || !data) {
        console.error("Import update error:", error);

        return {
          error:
            error?.code === "23505"
              ? "Pembaruan gagal karena data bertabrakan dengan data lain yang sudah terdaftar."
              : error?.code === "23502"
                ? "Pembaruan gagal karena kolom wajib database bernilai NULL."
                : "Import berhenti saat memperbarui data. Sebagian perubahan mungkin sudah tersimpan.",
          imported,
          updated,
          skipped,
          warnings: result.warnings,
        };
      }

      updated++;
    }

    /**
     * INSERT DATA BARU
     *
     * Data dimasukkan per batch agar tidak terlalu
     * besar dalam satu permintaan database.
     */
    const batchSize = 100;

    for (let index = 0; index < rowsToInsert.length; index += batchSize) {
      const batch = rowsToInsert.slice(index, index + batchSize);

      const { error } = await supabase.from("mudamudi").insert(batch);

      if (error) {
        console.error("Import batch error:", error);

        const remainingAfterBatch =
          rowsToInsert.length - imported - batch.length;

        return {
          error:
            error.code === "23502"
              ? "Import gagal karena kolom wajib database masih bernilai NULL. Periksa kolom wajib di Supabase."
              : error.code === "23505"
                ? "Import gagal karena terdapat data duplikat."
                : "Import berhenti saat menambahkan data baru. Sebagian perubahan mungkin sudah tersimpan.",
          imported,
          updated,
          skipped: skipped + batch.length + remainingAfterBatch,
          warnings: result.warnings,
        };
      }

      imported += batch.length;
    }

    revalidatePath("/admin/mudamudi");
    revalidatePath("/admin/riwayat");

    return {
      success: true,
      imported,
      updated,
      skipped,
      warnings: result.warnings,
    };
  } catch (error) {
    console.error("importMudamudi error:", error);

    return {
      error:
        error instanceof Error ? error.message : "Gagal mengimpor data Excel.",
    };
  }
}
