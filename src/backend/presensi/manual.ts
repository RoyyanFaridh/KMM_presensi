"use server";

import { requireAdmin } from "../auth/admin";
import { createClient } from "../supabase/server";
import { isMudamudiTargeted } from "./target";
import type { PresensiStatus } from "./types";

type AsalPeserta = "Umum" | "Pondok";
type KategoriPresensi = "peserta" | "panitia";

type ManualPresensiInput = {
  kegiatanId: number;
  mudamudiId: number;
  status: PresensiStatus;
  keterangan?: string | null;
  kegiatanSesiId?: number | null;
};

type KegiatanAccess = {
  id: number;
  nama: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  jam_mulai: string;
  jam_selesai: string;
  lokasi: string;
  desa: string[] | null;
  kelompok: string[] | null;
  asal_peserta: AsalPeserta[] | null;
  kelas: string[] | null;
  jenjang: string[] | null;
  jenis_kelamin: string | null;
  target_frozen_at: string | null;
};

type KegiatanSesiAccess = {
  id: number;
  kegiatan_id: number;
  nama_sesi: string;
  urutan: number;
  mulai_at: string;
  selesai_at: string;
};

type MudamudiPresensi = {
  id: number;
  nama: string;
  desa: string | null;
  kelompok: string | null;
  asal_peserta: AsalPeserta;
  kelas: string;
  jenjang: string | null;
  jenis_kelamin: string | null;
};

type MudamudiSnapshot = {
  mudamudi_id: number;
  nama_snapshot: string | null;
  desa_snapshot: string | null;
  kelompok_snapshot: string | null;
  asal_peserta_snapshot: string | null;
  kelas_snapshot: string | null;
  jenjang_snapshot: string | null;
  jenis_kelamin_snapshot: string | null;
};

type PanitiaAccess = {
  sie: string;
};

const VALID_STATUSES: PresensiStatus[] = [
  "hadir",
  "terlambat",
  "izin",
  "sakit",
  "alpa",
];

function isValidAsalPeserta(value: string | null): value is AsalPeserta {
  return value === "Umum" || value === "Pondok";
}

function canAccessKegiatan(
  kegiatan: Pick<KegiatanAccess, "desa">,
  adminDesa: string | null,
  isSuperAdmin: boolean,
): boolean {
  if (isSuperAdmin) return true;

  return (
    adminDesa !== null &&
    Array.isArray(kegiatan.desa) &&
    kegiatan.desa.length > 0 &&
    kegiatan.desa.every(
      (desa) => typeof desa === "string" && desa === adminDesa,
    )
  );
}

function canAccessMudamudi(
  mudamudi: Pick<MudamudiPresensi, "asal_peserta" | "desa">,
  adminDesa: string | null,
  isSuperAdmin: boolean,
): boolean {
  if (isSuperAdmin) return true;

  return (
    adminDesa !== null &&
    mudamudi.asal_peserta === "Umum" &&
    mudamudi.desa === adminDesa
  );
}

function createError(error: string) {
  return {
    success: false as const,
    error,
  };
}

export async function createManualPresensi(input: ManualPresensiInput) {
  const admin = await requireAdmin();
  const supabase = await createClient();

  // =========================================================
  // 1. Validasi input
  // =========================================================

  if (!Number.isInteger(input.kegiatanId) || input.kegiatanId <= 0) {
    return createError("Kegiatan tidak valid.");
  }

  if (!Number.isInteger(input.mudamudiId) || input.mudamudiId <= 0) {
    return createError("Muda-Mudi tidak valid.");
  }

  if (!VALID_STATUSES.includes(input.status)) {
    return createError("Status presensi tidak valid.");
  }

  if (
    input.kegiatanSesiId !== undefined &&
    input.kegiatanSesiId !== null &&
    (!Number.isInteger(input.kegiatanSesiId) || input.kegiatanSesiId <= 0)
  ) {
    return createError("Sesi kegiatan tidak valid.");
  }

  // =========================================================
  // 2. Ambil kegiatan
  // =========================================================

  const { data: kegiatanData, error: kegiatanError } = await supabase
    .from("kegiatan")
    .select(
      `
          id,
          nama,
          tanggal_mulai,
          tanggal_selesai,
          jam_mulai,
          jam_selesai,
          lokasi,
          desa,
          kelompok,
          asal_peserta,
          kelas,
          jenjang,
          jenis_kelamin,
          target_frozen_at
        `,
    )
    .eq("id", input.kegiatanId)
    .maybeSingle();

  if (kegiatanError) {
    console.error("Gagal mengambil kegiatan:", kegiatanError);

    return createError("Gagal mengambil data kegiatan.");
  }

  if (!kegiatanData) {
    return createError("Kegiatan tidak ditemukan.");
  }

  const kegiatan = kegiatanData as KegiatanAccess;

  if (!canAccessKegiatan(kegiatan, admin.desa, admin.isSuperAdmin)) {
    return createError("Kamu tidak memiliki akses ke kegiatan ini.");
  }

  // =========================================================
  // 3. Validasi sesi kegiatan
  // =========================================================

  let kegiatanSesi: KegiatanSesiAccess | null = null;

  if (input.kegiatanSesiId !== undefined && input.kegiatanSesiId !== null) {
    const { data: sesiData, error: sesiError } = await supabase
      .from("kegiatan_sesi")
      .select("id, kegiatan_id, nama_sesi, urutan, mulai_at, selesai_at")
      .eq("id", input.kegiatanSesiId)
      .eq("kegiatan_id", input.kegiatanId)
      .maybeSingle();

    if (sesiError) {
      console.error("Gagal mengambil sesi kegiatan:", sesiError);

      return createError("Gagal mengambil data sesi kegiatan.");
    }

    if (!sesiData) {
      return createError("Sesi tidak ditemukan atau bukan milik kegiatan ini.");
    }

    kegiatanSesi = sesiData as KegiatanSesiAccess;
  } else {
    const { data: sesiData, error: sesiError } = await supabase
      .from("kegiatan_sesi")
      .select("id")
      .eq("kegiatan_id", input.kegiatanId)
      .limit(1);

    if (sesiError) {
      console.error("Gagal memeriksa sesi kegiatan:", sesiError);

      return createError("Gagal memeriksa konfigurasi sesi kegiatan.");
    }

    if (sesiData && sesiData.length > 0) {
      return createError("Pilih sesi presensi terlebih dahulu.");
    }
  }

  // =========================================================
  // 4. Periksa apakah anggota merupakan panitia
  // =========================================================

  const { data: panitiaData, error: panitiaError } = await supabase
    .from("kegiatan_panitia")
    .select("sie")
    .eq("kegiatan_id", input.kegiatanId)
    .eq("mudamudi_id", input.mudamudiId)
    .maybeSingle();

  if (panitiaError) {
    console.error("Gagal memeriksa data panitia:", panitiaError);

    return createError("Gagal memeriksa penugasan panitia.");
  }

  const isPanitia = Boolean(panitiaData);
  const kategori: KategoriPresensi = isPanitia ? "panitia" : "peserta";

  let mudamudi: MudamudiPresensi;
  let siePanitia: string | null = null;

  // =========================================================
  // 5. Validasi anggota panitia
  // =========================================================

  if (isPanitia) {
    const panitia = panitiaData as PanitiaAccess;

    // Panitia tidak menggunakan snapshot peserta biasa.
    // Ambil identitas anggota langsung dari tabel mudamudi.
    // Tidak memakai deleted_at IS NULL karena penugasan
    // panitia merupakan penugasan khusus kegiatan.
    const { data: anggotaData, error: anggotaError } = await supabase
      .from("mudamudi")
      .select(
        "id, nama, desa, kelompok, asal_peserta, kelas, jenjang, jenis_kelamin",
      )
      .eq("id", input.mudamudiId)
      .maybeSingle();

    if (anggotaError) {
      console.error("Gagal mengambil data anggota panitia:", anggotaError);

      return createError("Gagal mengambil data anggota panitia.");
    }

    if (!anggotaData) {
      return createError("Data anggota panitia tidak ditemukan.");
    }

    if (!isValidAsalPeserta(anggotaData.asal_peserta)) {
      return createError("Data asal peserta panitia tidak valid.");
    }

    mudamudi = anggotaData as MudamudiPresensi;

    if (!canAccessMudamudi(mudamudi, admin.desa, admin.isSuperAdmin)) {
      return createError("Kamu tidak memiliki akses ke data Muda-Mudi ini.");
    }

    siePanitia = panitia.sie;
  } else if (kegiatan.target_frozen_at !== null) {
    // =======================================================
    // 6A. Peserta pada kegiatan yang sudah dibekukan
    // =======================================================

    const { data: snapshotData, error: snapshotError } = await supabase
      .from("kegiatan_mudamudi")
      .select(
        `
            mudamudi_id,
            nama_snapshot,
            desa_snapshot,
            kelompok_snapshot,
            asal_peserta_snapshot,
            kelas_snapshot,
            jenjang_snapshot,
            jenis_kelamin_snapshot
          `,
      )
      .eq("kegiatan_id", input.kegiatanId)
      .eq("mudamudi_id", input.mudamudiId)
      .maybeSingle();

    if (snapshotError) {
      console.error("Gagal mengambil snapshot sasaran:", snapshotError);

      return createError("Gagal memeriksa sasaran kegiatan.");
    }

    if (!snapshotData) {
      return createError("Muda-Mudi tidak termasuk sasaran kegiatan.");
    }

    const snapshot = snapshotData as MudamudiSnapshot;

    if (!isValidAsalPeserta(snapshot.asal_peserta_snapshot)) {
      console.error("Asal peserta pada snapshot tidak valid:", {
        kegiatanId: input.kegiatanId,
        mudamudiId: input.mudamudiId,
        asalPeserta: snapshot.asal_peserta_snapshot,
      });

      return createError("Data asal peserta pada snapshot tidak valid.");
    }

    mudamudi = {
      id: snapshot.mudamudi_id,
      nama: snapshot.nama_snapshot ?? "",
      desa: snapshot.desa_snapshot,
      kelompok: snapshot.kelompok_snapshot,
      asal_peserta: snapshot.asal_peserta_snapshot,
      kelas: snapshot.kelas_snapshot ?? "",
      jenjang: snapshot.jenjang_snapshot,
      jenis_kelamin: snapshot.jenis_kelamin_snapshot,
    };

    if (!canAccessMudamudi(mudamudi, admin.desa, admin.isSuperAdmin)) {
      return createError("Kamu tidak memiliki akses ke data Muda-Mudi ini.");
    }
  } else {
    // =======================================================
    // 6B. Peserta pada kegiatan yang belum dibekukan
    // =======================================================

    const { data: currentMudamudi, error: mudamudiError } = await supabase
      .from("mudamudi")
      .select(
        "id, nama, desa, kelompok, asal_peserta, kelas, jenjang, jenis_kelamin",
      )
      .eq("id", input.mudamudiId)
      .is("deleted_at", null)
      .maybeSingle();

    if (mudamudiError) {
      console.error("Gagal mengambil data Muda-Mudi:", mudamudiError);

      return createError("Gagal mengambil data Muda-Mudi.");
    }

    if (!currentMudamudi) {
      return createError(
        "Muda-Mudi tidak ditemukan atau tidak memiliki akses.",
      );
    }

    if (!isValidAsalPeserta(currentMudamudi.asal_peserta)) {
      return createError("Data asal peserta tidak valid.");
    }

    mudamudi = currentMudamudi as MudamudiPresensi;

    if (!canAccessMudamudi(mudamudi, admin.desa, admin.isSuperAdmin)) {
      return createError("Kamu tidak memiliki akses ke data Muda-Mudi ini.");
    }

    if (!isMudamudiTargeted(kegiatan, mudamudi)) {
      return createError("Muda-Mudi tidak termasuk sasaran kegiatan.");
    }
  }

  // =========================================================
  // 7. Periksa presensi yang sudah ada
  // =========================================================

  let presensiCheckQuery = supabase
    .from("presensi")
    .select("id")
    .eq("kegiatan_id", input.kegiatanId)
    .eq("mudamudi_id", input.mudamudiId);

  if (kegiatanSesi) {
    presensiCheckQuery = presensiCheckQuery.eq(
      "kegiatan_sesi_id",
      kegiatanSesi.id,
    );
  } else {
    presensiCheckQuery = presensiCheckQuery.is("kegiatan_sesi_id", null);
  }

  const { data: existingPresensi, error: presensiCheckError } =
    await presensiCheckQuery.limit(1).maybeSingle();

  if (presensiCheckError) {
    console.error("Gagal memeriksa presensi:", presensiCheckError);

    return createError("Gagal memeriksa status presensi.");
  }

  if (existingPresensi) {
    return {
      success: false as const,
      alreadyPresent: true,
      error: "Muda-Mudi tersebut sudah memiliki presensi pada sesi ini.",
    };
  }

  // =========================================================
  // 8. Simpan presensi
  // =========================================================

  const waktuCheckin =
    input.status === "hadir" || input.status === "terlambat"
      ? new Date().toISOString()
      : null;

  const keterangan = input.keterangan?.trim().slice(0, 500) || null;

  const { data: presensi, error: insertError } = await supabase
    .from("presensi")
    .insert({
      kegiatan_id: input.kegiatanId,
      mudamudi_id: input.mudamudiId,
      kegiatan_sesi_id: kegiatanSesi?.id ?? null,
      waktu_checkin: waktuCheckin,
      status: input.status,
      metode: "manual",
      keterangan,
    })
    .select(
      `
          id,
          kegiatan_id,
          mudamudi_id,
          kegiatan_sesi_id,
          waktu_checkin,
          status,
          metode,
          keterangan
        `,
    )
    .single();

  if (insertError) {
    console.error("Gagal menyimpan presensi manual:", insertError);

    if (insertError.code === "23505") {
      return {
        success: false as const,
        alreadyPresent: true,
        error: "Muda-Mudi tersebut sudah memiliki presensi pada sesi ini.",
      };
    }

    return createError("Presensi manual gagal disimpan.");
  }

  // =========================================================
  // 9. Kembalikan hasil
  // =========================================================

  return {
    success: true as const,
    data: {
      presensiId: presensi.id,
      kegiatanId: presensi.kegiatan_id,
      mudamudiId: presensi.mudamudi_id,
      kegiatanSesiId: presensi.kegiatan_sesi_id,
      waktuCheckin: presensi.waktu_checkin,
      status: presensi.status as PresensiStatus,
      metode: "manual" as const,
      kategori,
      sie: siePanitia,
      keterangan: presensi.keterangan,

      kegiatanSesi: kegiatanSesi
        ? {
            id: kegiatanSesi.id,
            nama: kegiatanSesi.nama_sesi,
            urutan: kegiatanSesi.urutan,
            mulaiAt: kegiatanSesi.mulai_at,
            selesaiAt: kegiatanSesi.selesai_at,
          }
        : null,

      kegiatan: {
        id: kegiatan.id,
        nama: kegiatan.nama,
        tanggalMulai: kegiatan.tanggal_mulai,
        tanggalSelesai: kegiatan.tanggal_selesai,
        jamMulai: kegiatan.jam_mulai,
        jamSelesai: kegiatan.jam_selesai,
        lokasi: kegiatan.lokasi,
      },

      mudamudi: {
        id: mudamudi.id,
        nama: mudamudi.nama,
        desa: mudamudi.desa,
        kelompok: mudamudi.kelompok,
        asalPeserta: mudamudi.asal_peserta,
        kelas: mudamudi.kelas,
        jenisKelamin: mudamudi.jenis_kelamin,
      },
    },
  };
}
