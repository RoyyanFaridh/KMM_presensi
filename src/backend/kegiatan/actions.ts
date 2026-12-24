"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "../auth/admin";
import { createClient } from "../supabase/server";
import { createAdminClient } from "../supabase/admin";

import {
  ASAL_PESERTA_OPTIONS,
  DESA_OPTIONS,
  JENIS_KELAMIN_OPTIONS,
  JENJANG_BY_KELAS,
  KELAS_OPTIONS,
  KELOMPOK_BY_DESA,
} from "../mudamudi/constants";

type PanitiaInput = {
  mudamudi_id: number;
  sie: string;
};

function normalize(value: string) {
  return value.trim().toLowerCase();
}

function normalizeArray(values: string[]) {
  return [...values].map(normalize).filter(Boolean).sort();
}

function sameArray(
  first: string[] | null | undefined,
  second: string[] | null | undefined,
) {
  const firstNormalized = normalizeArray(first ?? []);
  const secondNormalized = normalizeArray(second ?? []);

  if (firstNormalized.length !== secondNormalized.length) {
    return false;
  }

  return firstNormalized.every(
    (value, index) => value === secondNormalized[index],
  );
}

function getStringArray(formData: FormData, name: string) {
  return formData
    .getAll(name)
    .map((value) => String(value).trim())
    .filter(Boolean);
}

function isValidValues(values: string[], allowedValues: readonly string[]) {
  return (
    values.every((value) => allowedValues.includes(value)) &&
    new Set(values).size === values.length
  );
}

function canManageKegiatan(
  createdBy: string | null,
  userId: string,
  isSuperAdmin: boolean,
) {
  if (isSuperAdmin) {
    return true;
  }

  return Boolean(createdBy) && createdBy === userId;
}

function getAllowedKelompok(desa: string[]) {
  const kelompok = new Set<string>();

  for (const namaDesa of desa) {
    if (!DESA_OPTIONS.includes(namaDesa as (typeof DESA_OPTIONS)[number])) {
      continue;
    }

    const daftarKelompok =
      KELOMPOK_BY_DESA[namaDesa as keyof typeof KELOMPOK_BY_DESA];

    for (const namaKelompok of daftarKelompok) {
      kelompok.add(namaKelompok);
    }
  }

  return [...kelompok];
}

function normalizeKelompokSelection(
  desa: string[],
  kelompok: string[],
): string[] | null {
  if (kelompok.length === 0) {
    return null;
  }

  const allowedKelompok = getAllowedKelompok(desa);

  const semuaKelompokTerpilih =
    kelompok.length === allowedKelompok.length &&
    allowedKelompok.every((nama) => kelompok.includes(nama));

  if (semuaKelompokTerpilih) {
    return null;
  }

  return [...kelompok].sort();
}

function normalizeAsalPesertaSelection(asalPeserta: string[]) {
  return [...new Set(asalPeserta)].sort();
}

function getPanitiaInput(formData: FormData): {
  data: PanitiaInput[];
  error: string | null;
} {
  const rawPanitia = formData.getAll("panitia");

  if (rawPanitia.length > 0) {
    try {
      const parsed = JSON.parse(String(rawPanitia[0]));

      if (!Array.isArray(parsed)) {
        return {
          data: [],
          error: "Format data panitia tidak valid.",
        };
      }

      const data: PanitiaInput[] = parsed.map((item) => ({
        mudamudi_id: Number(item?.mudamudi_id),
        sie: String(item?.sie ?? "").trim(),
      }));

      return {
        data,
        error: validatePanitiaInput(data),
      };
    } catch {
      return {
        data: [],
        error: "Format data panitia tidak valid.",
      };
    }
  }

  const entries = new Map<number, Partial<PanitiaInput>>();

  for (const [key, value] of formData.entries()) {
    const match = key.match(/^panitia\[(\d+)\]\[(mudamudi_id|sie)\]$/);

    if (!match) continue;

    const index = Number(match[1]);
    const field = match[2];

    const current = entries.get(index) ?? {};

    if (field === "mudamudi_id") {
      current.mudamudi_id = Number(value);
    } else {
      current.sie = String(value).trim();
    }

    entries.set(index, current);
  }

  const data: PanitiaInput[] = [...entries.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, item]) => ({
      mudamudi_id: Number(item.mudamudi_id),
      sie: String(item.sie ?? "").trim(),
    }));

  return {
    data,
    error: validatePanitiaInput(data),
  };
}

function validatePanitiaInput(panitia: PanitiaInput[]) {
  const ids = panitia.map((item) => item.mudamudi_id);

  if (
    panitia.some(
      (item) =>
        !Number.isSafeInteger(item.mudamudi_id) || item.mudamudi_id <= 0,
    )
  ) {
    return "Data anggota panitia tidak valid.";
  }

  if (panitia.some((item) => item.sie.length > 100)) {
    return "Nama Sie maksimal 100 karakter.";
  }

  if (new Set(ids).size !== ids.length) {
    return "Anggota panitia tidak boleh dipilih lebih dari satu kali.";
  }

  return null;
}

function validateServer(
  nama: string,
  tanggalMulai: string,
  tanggalSelesai: string,
  jamMulai: string,
  jamSelesai: string,
  lokasi: string,
  desa: string[],
  kelompok: string[],
  asalPeserta: string[],
  kelas: string[],
  jenjang: string[],
  jenisKelamin: string,
  desaAdmin: string | null,
  isSuperAdmin: boolean,
) {
  if (!nama.trim()) {
    return "Nama kegiatan wajib diisi";
  }

  if (!tanggalMulai || !tanggalSelesai) {
    return "Tanggal mulai dan tanggal selesai wajib diisi";
  }

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(tanggalMulai) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(tanggalSelesai) ||
    Number.isNaN(Date.parse(`${tanggalMulai}T00:00:00`)) ||
    Number.isNaN(Date.parse(`${tanggalSelesai}T00:00:00`))
  ) {
    return "Format tanggal tidak valid";
  }

  if (tanggalSelesai < tanggalMulai) {
    return "Tanggal selesai harus setelah atau sama dengan tanggal mulai";
  }

  if (!jamMulai || !jamSelesai) {
    return "Jam mulai dan jam selesai wajib diisi";
  }

  if (
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(jamMulai) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(jamSelesai)
  ) {
    return "Format jam tidak valid";
  }

  if (tanggalMulai === tanggalSelesai && jamSelesai <= jamMulai) {
    return "Jam selesai harus setelah jam mulai";
  }

  if (!lokasi.trim()) {
    return "Lokasi wajib diisi";
  }

  if (asalPeserta.length === 0) {
    return "Pilih minimal satu asal peserta";
  }

  if (!isValidValues(asalPeserta, ASAL_PESERTA_OPTIONS)) {
    return "Pilihan asal peserta tidak valid";
  }

  const isUmumSelected = asalPeserta.includes("Umum");

  if (isUmumSelected) {
    if (desa.length === 0) {
      return "Pilih minimal satu desa";
    }

    if (!isValidValues(desa, DESA_OPTIONS)) {
      return "Pilihan desa tidak valid";
    }

    if (!isValidValues(kelompok, getAllowedKelompok(desa))) {
      return "Pilihan kelompok tidak valid atau tidak sesuai dengan desa";
    }
  } else if (desa.length > 0 || kelompok.length > 0) {
    return "Target desa dan kelompok tidak valid untuk peserta Pondok";
  }

  if (kelas.length === 0) {
    return "Pilih minimal satu kelas peserta";
  }

  if (!isValidValues(kelas, KELAS_OPTIONS)) {
    return "Pilihan kelas tidak valid";
  }

  const allowedJenjang = kelas.flatMap(
    (k) =>
      (JENJANG_BY_KELAS[k as keyof typeof JENJANG_BY_KELAS] ??
        []) as readonly string[],
  );

  if (jenjang.length > 0 && !isValidValues(jenjang, allowedJenjang)) {
    return "Pilihan jenjang tidak valid atau tidak sesuai dengan kelas yang dipilih";
  }

  for (const k of kelas) {
    const classJenjang =
      JENJANG_BY_KELAS[k as keyof typeof JENJANG_BY_KELAS] ?? [];

    if (
      classJenjang.length > 0 &&
      !classJenjang.some((j) => jenjang.includes(j))
    ) {
      return `Pilih minimal satu jenjang untuk kelas ${k}`;
    }
  }

  if (
    jenisKelamin !== "" &&
    !JENIS_KELAMIN_OPTIONS.includes(
      jenisKelamin as (typeof JENIS_KELAMIN_OPTIONS)[number],
    )
  ) {
    return "Pilihan jenis kelamin tidak valid";
  }

  if (!isSuperAdmin) {
    if (
      !desaAdmin ||
      !DESA_OPTIONS.includes(desaAdmin as (typeof DESA_OPTIONS)[number])
    ) {
      return "Profil admin tidak memiliki kewenangan desa yang valid";
    }

    if (desa.length !== 1 || desa[0] !== desaAdmin) {
      return "Admin desa hanya dapat membuat kegiatan di desanya sendiri";
    }
  }

  return null;
}

async function validatePanitiaMembers(
  panitia: PanitiaInput[],
  desaAdmin: string | null,
  isSuperAdmin: boolean,
) {
  if (panitia.length === 0) {
    return null;
  }

  const supabase = await createClient();

  const ids = panitia.map((item) => item.mudamudi_id);

  const { data, error } = await supabase
    .from("mudamudi")
    .select("id, desa, deleted_at")
    .in("id", ids);

  if (error) {
    console.error("Gagal memvalidasi anggota panitia:", error);
    return "Gagal memvalidasi anggota panitia.";
  }

  if (!data || data.length !== ids.length) {
    return "Ada anggota panitia yang tidak ditemukan.";
  }

  for (const member of data) {
    if (member.deleted_at !== null) {
      return "Muda-Mudi yang sudah dihapus tidak dapat menjadi panitia.";
    }

    if (!isSuperAdmin && member.desa !== desaAdmin) {
      return "Admin desa hanya dapat memilih panitia dari desanya sendiri.";
    }
  }

  return null;
}

async function attachCreatorInfo<T extends { created_by?: string | null }>(
  kegiatan: T[],
  includeCreator: boolean,
) {
  if (!includeCreator || kegiatan.length === 0) {
    return kegiatan.map((item) => ({
      ...item,
      creator_nama: null as string | null,
      creator_desa: null as string | null,
      creator_label: item.created_by
        ? "Informasi pembuat tidak tersedia"
        : "Belum tercatat",
    }));
  }

  const creatorIds = [
    ...new Set(
      kegiatan
        .map((item) => item.created_by)
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  if (creatorIds.length === 0) {
    return kegiatan.map((item) => ({
      ...item,
      creator_nama: null as string | null,
      creator_desa: null as string | null,
      creator_label: "Belum tercatat",
    }));
  }

  const adminClient = createAdminClient();

  const { data: profiles, error } = await adminClient
    .from("admin_profiles")
    .select("id, nama, desa")
    .in("id", creatorIds);

  if (error) {
    throw new Error("Gagal mengambil informasi pembuat kegiatan.");
  }

  const profileMap = new Map(
    (profiles ?? []).map((profile) => [profile.id, profile]),
  );

  return kegiatan.map((item) => {
    const profile = item.created_by ? profileMap.get(item.created_by) : null;

    let creatorLabel = "Belum tercatat";

    if (item.created_by && !profile) {
      creatorLabel = "Pembuat tidak ditemukan";
    } else if (profile) {
      creatorLabel = profile.desa
        ? `Admin Desa ${profile.desa}`
        : "Admin Daerah";
    }

    return {
      ...item,
      creator_nama: profile?.nama ?? null,
      creator_desa: profile?.desa ?? null,
      creator_label: creatorLabel,
    };
  });
}

async function saveKegiatanPanitia(
  kegiatanId: number,
  panitia: PanitiaInput[],
) {
  const supabase = await createClient();

  const { data: existing, error: existingError } = await supabase
    .from("kegiatan_panitia")
    .select("mudamudi_id")
    .eq("kegiatan_id", kegiatanId);

  if (existingError) {
    console.error("Gagal membaca penugasan panitia:", existingError);
    return "Gagal membaca penugasan panitia.";
  }

  const existingIds = new Set((existing ?? []).map((item) => item.mudamudi_id));

  const newIds = new Set(panitia.map((item) => item.mudamudi_id));

  const toDelete = [...existingIds].filter((id) => !newIds.has(id));

  const toInsert = panitia.filter((item) => !existingIds.has(item.mudamudi_id));

  const toUpdate = panitia.filter((item) => existingIds.has(item.mudamudi_id));

  if (toDelete.length > 0) {
    const { error } = await supabase
      .from("kegiatan_panitia")
      .delete()
      .eq("kegiatan_id", kegiatanId)
      .in("mudamudi_id", toDelete);

    if (error) {
      console.error("Gagal menghapus penugasan panitia:", error);
      return "Gagal memperbarui daftar panitia.";
    }
  }

  for (const item of toUpdate) {
    const { error } = await supabase
      .from("kegiatan_panitia")
      .update({ sie: item.sie })
      .eq("kegiatan_id", kegiatanId)
      .eq("mudamudi_id", item.mudamudi_id);

    if (error) {
      console.error("Gagal memperbarui Sie panitia:", error);
      return "Gagal memperbarui Sie panitia.";
    }
  }

  if (toInsert.length > 0) {
    const { error } = await supabase.from("kegiatan_panitia").insert(
      toInsert.map((item) => ({
        kegiatan_id: kegiatanId,
        mudamudi_id: item.mudamudi_id,
        sie: item.sie,
      })),
    );

    if (error) {
      console.error("Gagal menambahkan panitia:", error);
      return "Gagal menyimpan anggota panitia.";
    }
  }

  return null;
}

export async function getKegiatan() {
  const { user, isSuperAdmin } = await requireAdmin();
  const supabase = await createClient();

  let query = supabase
    .from("kegiatan")
    .select(
      "id, nama, tanggal_mulai, tanggal_selesai, jam_mulai, jam_selesai, lokasi, desa, kelompok, asal_peserta, kelas, jenjang, jenis_kelamin, created_at, created_by",
    )
    .order("tanggal_mulai", { ascending: false })
    .order("jam_mulai", { ascending: false });

  if (!isSuperAdmin) {
    query = query.eq("created_by", user.id);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message);
  }

  return attachCreatorInfo(data ?? [], true);
}

export async function addKegiatan(formData: FormData) {
  const { user, desa: desaAdmin, isSuperAdmin } = await requireAdmin();
  const supabase = await createClient();

  const nama = String(formData.get("nama") ?? "").trim();
  const tanggalMulai = String(formData.get("tanggal_mulai") ?? "").trim();
  const tanggalSelesai = String(formData.get("tanggal_selesai") ?? "").trim();
  const jamMulai = String(formData.get("jam_mulai") ?? "").trim();
  const jamSelesai = String(formData.get("jam_selesai") ?? "").trim();
  const lokasi = String(formData.get("lokasi") ?? "").trim();

  const desa = isSuperAdmin
    ? getStringArray(formData, "desa")
    : desaAdmin
      ? [desaAdmin]
      : [];

  const kelompok = getStringArray(formData, "kelompok");
  const asalPeserta = getStringArray(formData, "asal_peserta");
  const kelas = getStringArray(formData, "kelas");
  const jenjang = getStringArray(formData, "jenjang");
  const jenisKelamin = String(formData.get("jenis_kelamin") ?? "").trim();

  const { data: panitia, error: panitiaParseError } = getPanitiaInput(formData);

  if (panitiaParseError) {
    return { error: panitiaParseError };
  }

  const validationError = validateServer(
    nama,
    tanggalMulai,
    tanggalSelesai,
    jamMulai,
    jamSelesai,
    lokasi,
    desa,
    kelompok,
    asalPeserta,
    kelas,
    jenjang,
    jenisKelamin,
    desaAdmin,
    isSuperAdmin,
  );

  if (validationError) {
    return { error: validationError };
  }

  const panitiaValidationError = await validatePanitiaMembers(
    panitia,
    desaAdmin,
    isSuperAdmin,
  );

  if (panitiaValidationError) {
    return { error: panitiaValidationError };
  }

  const kelompokTersimpan = normalizeKelompokSelection(desa, kelompok);
  const asalPesertaTersimpan = normalizeAsalPesertaSelection(asalPeserta);

  const { data: candidates, error: candidatesError } = await supabase
    .from("kegiatan")
    .select(
      "id, nama, tanggal_mulai, tanggal_selesai, jam_mulai, jam_selesai, lokasi, desa, kelompok, asal_peserta, kelas, jenjang, jenis_kelamin",
    )
    .eq("tanggal_mulai", tanggalMulai)
    .eq("tanggal_selesai", tanggalSelesai);

  if (candidatesError) {
    return { error: candidatesError.message };
  }

  const isDuplicate = (candidates ?? []).some(
    (item) =>
      normalize(item.nama) === normalize(nama) &&
      item.jam_mulai === jamMulai &&
      item.jam_selesai === jamSelesai &&
      normalize(item.lokasi ?? "") === normalize(lokasi) &&
      sameArray(item.desa, desa) &&
      sameArray(item.kelompok, kelompokTersimpan) &&
      sameArray(item.asal_peserta, asalPesertaTersimpan) &&
      sameArray(item.kelas, kelas) &&
      sameArray(item.jenjang, jenjang.length > 0 ? jenjang : null) &&
      (item.jenis_kelamin ?? "") === jenisKelamin,
  );

  if (isDuplicate) {
    return { error: "Kegiatan dengan data yang sama sudah ada" };
  }

  const { data: created, error: createError } = await supabase
    .from("kegiatan")
    .insert({
      nama,
      tanggal_mulai: tanggalMulai,
      tanggal_selesai: tanggalSelesai,
      jam_mulai: jamMulai,
      jam_selesai: jamSelesai,
      lokasi,
      desa,
      kelompok: kelompokTersimpan,
      asal_peserta: asalPesertaTersimpan,
      kelas: kelas.length > 0 ? kelas : null,
      jenjang: jenjang.length > 0 ? [...new Set(jenjang)].sort() : null,
      jenis_kelamin: jenisKelamin || null,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (createError || !created) {
    return { error: createError?.message ?? "Gagal membuat kegiatan." };
  }

  const savePanitiaError = await saveKegiatanPanitia(created.id, panitia);

  if (savePanitiaError) {
    const { error: rollbackError } = await supabase
      .from("kegiatan")
      .delete()
      .eq("id", created.id);

    if (rollbackError) {
      console.error("Rollback kegiatan gagal:", rollbackError);
      return {
        error:
          "Panitia gagal disimpan dan kegiatan baru gagal dibatalkan. Periksa data kegiatan.",
      };
    }

    return { error: savePanitiaError };
  }

  revalidatePath("/admin/kegiatan");
  revalidatePath("/admin");

  return { success: true };
}

export async function updateKegiatan(id: number, formData: FormData) {
  const { user, desa: desaAdmin, isSuperAdmin } = await requireAdmin();
  const supabase = await createClient();

  if (!Number.isSafeInteger(id) || id <= 0) {
    return { error: "ID kegiatan tidak valid" };
  }

  const nama = String(formData.get("nama") ?? "").trim();
  const tanggalMulai = String(formData.get("tanggal_mulai") ?? "").trim();
  const tanggalSelesai = String(formData.get("tanggal_selesai") ?? "").trim();
  const jamMulai = String(formData.get("jam_mulai") ?? "").trim();
  const jamSelesai = String(formData.get("jam_selesai") ?? "").trim();
  const lokasi = String(formData.get("lokasi") ?? "").trim();

  const desa = isSuperAdmin
    ? getStringArray(formData, "desa")
    : desaAdmin
      ? [desaAdmin]
      : [];

  const kelompok = getStringArray(formData, "kelompok");
  const asalPeserta = getStringArray(formData, "asal_peserta");
  const kelas = getStringArray(formData, "kelas");
  const jenjang = getStringArray(formData, "jenjang");
  const jenisKelamin = String(formData.get("jenis_kelamin") ?? "").trim();

  const { data: panitia, error: panitiaParseError } = getPanitiaInput(formData);

  if (panitiaParseError) {
    return { error: panitiaParseError };
  }

  const validationError = validateServer(
    nama,
    tanggalMulai,
    tanggalSelesai,
    jamMulai,
    jamSelesai,
    lokasi,
    desa,
    kelompok,
    asalPeserta,
    kelas,
    jenjang,
    jenisKelamin,
    desaAdmin,
    isSuperAdmin,
  );

  if (validationError) {
    return { error: validationError };
  }

  const { data: existing, error: existingError } = await supabase
    .from("kegiatan")
    .select("id, created_by, target_frozen_at")
    .eq("id", id)
    .maybeSingle();

  if (existingError) {
    return { error: existingError.message };
  }

  if (!existing) {
    return { error: "Kegiatan tidak ditemukan" };
  }

  if (!canManageKegiatan(existing.created_by, user.id, isSuperAdmin)) {
    return {
      error: "Kamu tidak memiliki kewenangan untuk mengubah kegiatan ini",
    };
  }

  if (existing.target_frozen_at) {
    return {
      error:
        "Kegiatan sudah dibekukan. Data dan penugasan panitia tidak dapat diubah.",
    };
  }

  const panitiaValidationError = await validatePanitiaMembers(
    panitia,
    desaAdmin,
    isSuperAdmin,
  );

  if (panitiaValidationError) {
    return { error: panitiaValidationError };
  }

  const kelompokTersimpan = normalizeKelompokSelection(desa, kelompok);
  const asalPesertaTersimpan = normalizeAsalPesertaSelection(asalPeserta);

  const { data: candidates, error: candidatesError } = await supabase
    .from("kegiatan")
    .select(
      "id, nama, tanggal_mulai, tanggal_selesai, jam_mulai, jam_selesai, lokasi, desa, kelompok, asal_peserta, kelas, jenjang, jenis_kelamin",
    )
    .eq("tanggal_mulai", tanggalMulai)
    .eq("tanggal_selesai", tanggalSelesai)
    .neq("id", id);

  if (candidatesError) {
    return { error: candidatesError.message };
  }

  const isDuplicate = (candidates ?? []).some(
    (item) =>
      normalize(item.nama) === normalize(nama) &&
      item.jam_mulai === jamMulai &&
      item.jam_selesai === jamSelesai &&
      normalize(item.lokasi ?? "") === normalize(lokasi) &&
      sameArray(item.desa, desa) &&
      sameArray(item.kelompok, kelompokTersimpan) &&
      sameArray(item.asal_peserta, asalPesertaTersimpan) &&
      sameArray(item.kelas, kelas) &&
      sameArray(item.jenjang, jenjang.length > 0 ? jenjang : null) &&
      (item.jenis_kelamin ?? "") === jenisKelamin,
  );

  if (isDuplicate) {
    return { error: "Kegiatan dengan data yang sama sudah ada" };
  }

  const { data: updated, error } = await supabase
    .from("kegiatan")
    .update({
      nama,
      tanggal_mulai: tanggalMulai,
      tanggal_selesai: tanggalSelesai,
      jam_mulai: jamMulai,
      jam_selesai: jamSelesai,
      lokasi,
      desa,
      kelompok: kelompokTersimpan,
      asal_peserta: asalPesertaTersimpan,
      kelas: kelas.length > 0 ? kelas : null,
      jenjang: jenjang.length > 0 ? [...new Set(jenjang)].sort() : null,
      jenis_kelamin: jenisKelamin || null,
    })
    .eq("id", id)
    .select("id");

  if (error) {
    return { error: error.message };
  }

  if (!updated || updated.length === 0) {
    return {
      error: "Kegiatan gagal diperbarui. Periksa kembali kewenangan admin.",
    };
  }

  const savePanitiaError = await saveKegiatanPanitia(id, panitia);

  if (savePanitiaError) {
    return {
      error: `${savePanitiaError} Data kegiatan sudah diperbarui, tetapi penugasan panitia belum berhasil disinkronkan.`,
    };
  }

  revalidatePath("/admin/kegiatan");
  revalidatePath("/admin");

  return { success: true };
}

export async function deleteKegiatan(id: number) {
  const { user, isSuperAdmin } = await requireAdmin();
  const supabase = await createClient();

  if (!Number.isSafeInteger(id) || id <= 0) {
    return { error: "ID kegiatan tidak valid" };
  }

  const { data: existing, error: existingError } = await supabase
    .from("kegiatan")
    .select("id, created_by")
    .eq("id", id)
    .maybeSingle();

  if (existingError) {
    return { error: existingError.message };
  }

  if (!existing) {
    return { error: "Kegiatan tidak ditemukan" };
  }

  if (!canManageKegiatan(existing.created_by, user.id, isSuperAdmin)) {
    return {
      error: "Kamu tidak memiliki kewenangan untuk menghapus kegiatan ini",
    };
  }

  const { data: deleted, error } = await supabase
    .from("kegiatan")
    .delete()
    .eq("id", id)
    .select("id");

  if (error) {
    return { error: error.message };
  }

  if (!deleted || deleted.length === 0) {
    return {
      error: "Kegiatan gagal dihapus. Periksa kembali kewenangan admin.",
    };
  }

  revalidatePath("/admin/kegiatan");
  revalidatePath("/admin");

  return { success: true };
}

export async function getKegiatanFormContext() {
  const { desa, isSuperAdmin } = await requireAdmin();

  return {
    desaAdmin: desa,
    isSuperAdmin,
  };
}
