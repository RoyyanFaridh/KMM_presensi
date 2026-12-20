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

type ActionResult = {
  success?: boolean;
  error?: string;
};

function isValidDesa(desa: string): boolean {
  return DESA_OPTIONS.includes(desa as (typeof DESA_OPTIONS)[number]);
}

function isValidKelompok(desa: string, kelompok: string): boolean {
  if (!isValidDesa(desa)) return false;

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

function normalizeForCompare(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

function validate(data: ReturnType<typeof readFormData>): string | null {
  if (!data.nama.trim()) return "Nama wajib diisi";

  if (/\d/.test(data.nama)) {
    return "Nama tidak boleh mengandung angka";
  }

  if (!isValidAsalPeserta(data.asalPeserta)) {
    return "Asal peserta wajib dipilih (Umum atau Pondok)";
  }

  if (!isValidJenisKelamin(data.jenisKelamin)) {
    return "Jenis kelamin wajib dipilih";
  }

  if (data.asalPeserta === "Umum") {
    if (!isValidDesa(data.desa)) {
      return "Desa tidak valid";
    }

    if (!isValidKelompok(data.desa, data.kelompok)) {
      return "Kelompok tidak sesuai dengan desa";
    }

    if (!isValidJenjang(data.jenjang)) {
      return "Jenjang wajib dipilih dan harus sesuai dengan pilihan yang tersedia";
    }
  }

  if (data.asalPeserta === "Pondok") {
    if (!isValidKelasPondok(data.kelas)) {
      return "Kelas Pondok wajib dipilih (Pelajar atau Usia Nikah)";
    }
  }

  if (data.tahunLahirRaw !== "") {
    const tahunLahir = Number(data.tahunLahirRaw);
    const currentYear = new Date().getFullYear();

    if (
      !Number.isInteger(tahunLahir) ||
      tahunLahir < 1900 ||
      tahunLahir > currentYear
    ) {
      return `Tahun lahir harus berupa angka antara 1900 dan ${currentYear}`;
    }
  }

  return null;
}

function readFormData(formData: FormData) {
  const nama = String(formData.get("nama") ?? "").trim();

  const asalPesertaRaw = String(formData.get("asal_peserta") ?? "").trim();
  const asalPeserta = asalPesertaRaw || "Umum";

  const desaRaw = String(formData.get("desa") ?? "").trim();
  const kelompokRaw = String(formData.get("kelompok") ?? "").trim();

  const jenisKelamin = String(formData.get("jenis_kelamin") ?? "").trim();

  const jenjangRaw = String(formData.get("jenjang") ?? "").trim();
  const kelasRaw = String(formData.get("kelas") ?? "").trim();

  const tahunLahirRaw = String(formData.get("tahun_lahir") ?? "").trim();
  const tahunLahir = tahunLahirRaw === "" ? null : Number(tahunLahirRaw);

  const isPondok = asalPeserta === "Pondok";

  const desa = isPondok ? "" : desaRaw;
  const kelompok = isPondok ? "" : kelompokRaw;
  const jenjang = isPondok ? "" : jenjangRaw;

  const kelas = isPondok
    ? kelasRaw
    : isValidJenjang(jenjang)
      ? calculateKelasFromJenjang(jenjang)
      : "";

  return {
    nama,
    desa,
    kelompok,
    asalPeserta,
    jenisKelamin,
    jenjang,
    kelas,
    tahunLahir,
    tahunLahirRaw,
    tempatLahir: String(formData.get("tempat_lahir") ?? "").trim() || null,
    noHp: String(formData.get("no_hp") ?? "").trim() || null,
    pekerjaan: String(formData.get("pekerjaan") ?? "").trim() || null,
    alamat: String(formData.get("alamat") ?? "").trim() || null,
  };
}

function getDatabaseLocation(data: ReturnType<typeof readFormData>) {
  if (data.asalPeserta === "Pondok") {
    return {
      desa: null,
      kelompok: null,
      jenjang: null,
    };
  }

  return {
    desa: data.desa,
    kelompok: data.kelompok,
    jenjang: data.jenjang,
  };
}

function buildCandidateQuery(
  supabase: Awaited<ReturnType<typeof createClient>>,
  data: ReturnType<typeof readFormData>,
) {
  let query = supabase
    .from("mudamudi")
    .select("id, nama, kelas, asal_peserta")
    .eq("asal_peserta", data.asalPeserta)
    .is("deleted_at", null);

  if (data.asalPeserta === "Pondok") {
    query = query.is("desa", null).is("kelompok", null);
  } else {
    query = query.eq("desa", data.desa).eq("kelompok", data.kelompok);
  }

  return query;
}

function isDuplicateRecord(
  candidates: Array<{
    id: number;
    nama: string;
    kelas: string | null;
    asal_peserta: string;
  }> | null,
  nama: string,
  kelas: string,
  asalPeserta: string,
): boolean {
  const normalizedNama = normalizeForCompare(nama);
  const normalizedKelas = normalizeForCompare(kelas);

  return (
    candidates?.some(
      (candidate) =>
        normalizeForCompare(candidate.nama) === normalizedNama &&
        normalizeForCompare(candidate.kelas) === normalizedKelas &&
        candidate.asal_peserta === asalPeserta,
    ) ?? false
  );
}

export async function addMudamudi(formData: FormData): Promise<ActionResult> {
  const { desa: adminDesa, isSuperAdmin } = await requireAdmin();
  const supabase = await createClient();

  const form = readFormData(formData);

  // Pondok hanya boleh ditambahkan oleh admin daerah.
  if (form.asalPeserta === "Pondok" && !isSuperAdmin) {
    return {
      error: "Data Muda-Mudi Pondok hanya dapat ditambahkan oleh admin daerah",
    };
  }

  if (!isSuperAdmin && !adminDesa) {
    return { error: "Desa admin tidak valid" };
  }

  // Admin desa tidak boleh menentukan desa sendiri.
  const data = {
    ...form,
    desa:
      form.asalPeserta === "Pondok"
        ? ""
        : isSuperAdmin
          ? form.desa
          : adminDesa!,
  };

  const validationError = validate(data);

  if (validationError) return { error: validationError };

  const nama = toTitleCase(data.nama);

  const { data: candidates, error: candidateError } = await buildCandidateQuery(
    supabase,
    data,
  );

  if (candidateError) {
    console.error("addMudamudi candidate query error:", candidateError);
    return { error: "Gagal memeriksa duplikasi data Muda-Mudi" };
  }

  if (isDuplicateRecord(candidates, nama, data.kelas, data.asalPeserta)) {
    return {
      error:
        "Data dengan nama, kelas, dan asal peserta yang sama sudah terdaftar",
    };
  }

  const location = getDatabaseLocation(data);

  const { error } = await supabase.from("mudamudi").insert({
    nama,
    ...location,
    asal_peserta: data.asalPeserta,
    jenis_kelamin: data.jenisKelamin,
    tempat_lahir: data.tempatLahir,
    tahun_lahir: data.tahunLahir,
    kelas: data.kelas,
    no_hp: data.noHp,
    pekerjaan: data.pekerjaan,
    alamat: data.alamat,
  });

  if (error) {
    console.error("addMudamudi insert error:", error);

    if (error.code === "23505") {
      return { error: "Data dengan kombinasi ini sudah ada" };
    }

    if (error.code === "23502") {
      return {
        error:
          "Penyimpanan gagal karena ada kolom wajib database yang kosong. Periksa pengaturan kolom di Supabase.",
      };
    }

    return { error: "Gagal menyimpan data Muda-Mudi. Periksa log server." };
  }

  revalidatePath("/admin/mudamudi");

  return { success: true };
}

export async function updateMudamudi(
  id: number,
  formData: FormData,
): Promise<ActionResult> {
  const { desa: adminDesa, isSuperAdmin } = await requireAdmin();
  const supabase = await createClient();

  if (!Number.isInteger(id) || id <= 0) {
    return { error: "ID Muda-Mudi tidak valid" };
  }

  if (!isSuperAdmin && !adminDesa) {
    return { error: "Desa admin tidak valid" };
  }

  let existingQuery = supabase
    .from("mudamudi")
    .select("id, desa, asal_peserta")
    .eq("id", id)
    .is("deleted_at", null);

  if (!isSuperAdmin) {
    existingQuery = existingQuery.eq("desa", adminDesa);
  }

  const { data: existing, error: existingError } =
    await existingQuery.maybeSingle();

  if (existingError) {
    console.error("updateMudamudi existing query error:", existingError);
    return { error: "Gagal memeriksa data Muda-Mudi" };
  }

  if (!existing) {
    return {
      error: "Data Muda-Mudi tidak ditemukan atau tidak dapat diakses",
    };
  }

  // Admin desa tidak boleh mengubah data menjadi Pondok.
  const form = readFormData(formData);

  if (form.asalPeserta === "Pondok" && !isSuperAdmin) {
    return {
      error: "Data Muda-Mudi Pondok hanya dapat dikelola oleh admin daerah",
    };
  }

  // Pondok hanya bisa diedit oleh admin daerah.
  if (existing.asal_peserta === "Pondok" && !isSuperAdmin) {
    return {
      error: "Data Muda-Mudi Pondok hanya dapat dikelola oleh admin daerah",
    };
  }

  const data = {
    ...form,
    desa:
      form.asalPeserta === "Pondok"
        ? ""
        : isSuperAdmin
          ? form.desa
          : adminDesa!,
  };

  const validationError = validate(data);

  if (validationError) return { error: validationError };

  const nama = toTitleCase(data.nama);

  const { data: candidates, error: candidateError } = await buildCandidateQuery(
    supabase,
    data,
  ).neq("id", id);

  if (candidateError) {
    console.error("updateMudamudi candidate query error:", candidateError);
    return { error: "Gagal memeriksa duplikasi data Muda-Mudi" };
  }

  if (isDuplicateRecord(candidates, nama, data.kelas, data.asalPeserta)) {
    return {
      error:
        "Data dengan nama, kelas, dan asal peserta yang sama sudah terdaftar",
    };
  }

  const location = getDatabaseLocation(data);

  const { error } = await supabase
    .from("mudamudi")
    .update({
      nama,
      ...location,
      asal_peserta: data.asalPeserta,
      jenis_kelamin: data.jenisKelamin,
      tempat_lahir: data.tempatLahir,
      tahun_lahir: data.tahunLahir,
      kelas: data.kelas,
      no_hp: data.noHp,
      pekerjaan: data.pekerjaan,
      alamat: data.alamat,
    })
    .eq("id", id)
    .is("deleted_at", null);

  if (error) {
    console.error("updateMudamudi update error:", error);

    if (error.code === "23505") {
      return { error: "Data dengan kombinasi ini sudah ada" };
    }

    if (error.code === "23502") {
      return {
        error:
          "Pembaruan gagal karena kolom wajib database bernilai NULL. Periksa kolom wajib di Supabase.",
      };
    }

    return { error: "Gagal memperbarui data Muda-Mudi. Periksa log server." };
  }

  revalidatePath("/admin/mudamudi");

  return { success: true };
}

export async function deleteMudamudi(id: number): Promise<ActionResult> {
  const { desa: adminDesa, isSuperAdmin, user } = await requireAdmin();
  const supabase = await createClient();

  if (!Number.isInteger(id) || id <= 0) {
    return { error: "ID Muda-Mudi tidak valid" };
  }

  if (!isSuperAdmin && !adminDesa) {
    return { error: "Desa admin tidak valid" };
  }

  let query = supabase
    .from("mudamudi")
    .update({
      deleted_at: new Date().toISOString(),
      deleted_by: user.id,
    })
    .eq("id", id)
    .is("deleted_at", null);

  if (!isSuperAdmin) {
    query = query.eq("desa", adminDesa);
  }

  const { data, error } = await query.select("id");

  if (error) {
    console.error("deleteMudamudi error:", error);
    return { error: "Gagal menghapus data Muda-Mudi" };
  }

  if (!data || data.length === 0) {
    return {
      error: "Data Muda-Mudi tidak ditemukan atau tidak dapat diakses",
    };
  }

  revalidatePath("/admin/mudamudi");
  revalidatePath("/admin/riwayat");

  return { success: true };
}

export async function getMudamudi() {
  const { desa: adminDesa, isSuperAdmin } = await requireAdmin();
  const supabase = await createClient();

  if (!isSuperAdmin && !adminDesa) {
    return { data: [], error: "Desa admin tidak valid" };
  }

  let query = supabase.from("mudamudi").select("*").is("deleted_at", null);

  if (!isSuperAdmin) {
    query = query.eq("desa", adminDesa);
  }

  const { data, error } = await query.order("created_at", {
    ascending: false,
  });

  if (error) {
    console.error("getMudamudi error:", error);
    return { data: [], error: "Gagal mengambil data Muda-Mudi" };
  }

  return { data: data ?? [], error: null };
}

export async function searchMudamudiNames(query: string) {
  const { desa: adminDesa, isSuperAdmin } = await requireAdmin();
  const supabase = await createClient();
  const keyword = query.trim();

  if (!keyword) return { data: [], error: null };

  if (!isSuperAdmin && !adminDesa) {
    return { data: [], error: "Desa admin tidak valid" };
  }

  let searchQuery = supabase
    .from("mudamudi")
    .select("id, nama, desa, kelompok")
    .ilike("nama", `%${keyword}%`)
    .is("deleted_at", null);

  if (!isSuperAdmin) {
    searchQuery = searchQuery.eq("desa", adminDesa);
  }

  const { data, error } = await searchQuery
    .order("nama", { ascending: true })
    .limit(5);

  if (error) {
    console.error("searchMudamudiNames error:", error);
    return { data: [], error: "Gagal mencari nama Muda-Mudi" };
  }

  return { data: data ?? [], error: null };
}
