"use server";

import { requireAdmin } from "../auth/admin";
import { createClient } from "../supabase/server";
import { isMudamudiTargeted } from "./target";
import type { PresensiStatus } from "./types";

type AsalPeserta = "Umum" | "Pondok";

type ManualPresensiInput = {
  kegiatanId: number;
  mudamudiId: number;
  status: PresensiStatus;
  keterangan?: string | null;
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

/**
 * Admin desa hanya boleh mengakses peserta Umum di desanya sendiri.
 * Peserta Pondok hanya dapat dikelola oleh admin daerah/superadmin.
 */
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

export async function createManualPresensi(input: ManualPresensiInput) {
  const admin = await requireAdmin();
  const supabase = await createClient();

  // 1. Validasi input.
  if (!Number.isInteger(input.kegiatanId) || input.kegiatanId <= 0) {
    return {
      success: false,
      error: "Kegiatan tidak valid.",
    };
  }

  if (!Number.isInteger(input.mudamudiId) || input.mudamudiId <= 0) {
    return {
      success: false,
      error: "Muda-Mudi tidak valid.",
    };
  }

  if (!VALID_STATUSES.includes(input.status)) {
    return {
      success: false,
      error: "Status presensi tidak valid.",
    };
  }

  // 2. Ambil data kegiatan.
  const { data: kegiatanData, error: kegiatanError } = await supabase
    .from("kegiatan")
    .select(
      "id, nama, tanggal_mulai, tanggal_selesai, jam_mulai, jam_selesai, lokasi, desa, kelompok, asal_peserta, kelas, jenjang, jenis_kelamin, target_frozen_at",
    )
    .eq("id", input.kegiatanId)
    .maybeSingle();

  if (kegiatanError) {
    console.error("Gagal mengambil kegiatan:", kegiatanError);

    return {
      success: false,
      error: "Gagal mengambil data kegiatan.",
    };
  }

  if (!kegiatanData) {
    return {
      success: false,
      error: "Kegiatan tidak ditemukan.",
    };
  }

  const kegiatan = kegiatanData as KegiatanAccess;

  // 3. Periksa hak akses kegiatan.
  if (!canAccessKegiatan(kegiatan, admin.desa, admin.isSuperAdmin)) {
    return {
      success: false,
      error: "Kamu tidak memiliki akses ke kegiatan ini.",
    };
  }

  let mudamudi: MudamudiPresensi;

  // 4. Jika target sudah dibekukan, gunakan snapshot.
  if (kegiatan.target_frozen_at !== null) {
    const { data: snapshotData, error: snapshotError } = await supabase
      .from("kegiatan_mudamudi")
      .select(
        "mudamudi_id, nama_snapshot, desa_snapshot, kelompok_snapshot, asal_peserta_snapshot, kelas_snapshot, jenjang_snapshot, jenis_kelamin_snapshot",
      )
      .eq("kegiatan_id", input.kegiatanId)
      .eq("mudamudi_id", input.mudamudiId)
      .maybeSingle();

    if (snapshotError) {
      console.error("Gagal mengambil snapshot sasaran:", snapshotError);

      return {
        success: false,
        error: "Gagal memeriksa sasaran kegiatan.",
      };
    }

    if (!snapshotData) {
      return {
        success: false,
        error: "Muda-Mudi tidak termasuk sasaran kegiatan.",
      };
    }

    const snapshot = snapshotData as MudamudiSnapshot;

    if (!isValidAsalPeserta(snapshot.asal_peserta_snapshot)) {
      console.error("Asal peserta pada snapshot tidak valid:", {
        kegiatanId: input.kegiatanId,
        mudamudiId: input.mudamudiId,
        asalPeserta: snapshot.asal_peserta_snapshot,
      });

      return {
        success: false,
        error: "Data asal peserta pada snapshot tidak valid.",
      };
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

    // Hak akses peserta tetap diperiksa berdasarkan data snapshot.
    if (!canAccessMudamudi(mudamudi, admin.desa, admin.isSuperAdmin)) {
      return {
        success: false,
        error: "Kamu tidak memiliki akses ke data Muda-Mudi ini.",
      };
    }
  } else {
    // 5. Jika target belum dibekukan, gunakan data Muda-Mudi terbaru.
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

      return {
        success: false,
        error: "Gagal mengambil data Muda-Mudi.",
      };
    }

    if (!currentMudamudi) {
      return {
        success: false,
        error: "Muda-Mudi tidak ditemukan atau tidak memiliki akses.",
      };
    }

    if (!isValidAsalPeserta(currentMudamudi.asal_peserta)) {
      return {
        success: false,
        error: "Data asal peserta tidak valid.",
      };
    }

    mudamudi = currentMudamudi as MudamudiPresensi;

    // Hak akses peserta diperiksa sebelum validasi target.
    if (!canAccessMudamudi(mudamudi, admin.desa, admin.isSuperAdmin)) {
      return {
        success: false,
        error: "Kamu tidak memiliki akses ke data Muda-Mudi ini.",
      };
    }

    // Validasi seluruh kriteria target.
    // isMudamudiTargeted harus melewati desa, kelompok, dan jenjang
    // untuk Pondok karena nilainya memang NULL.
    if (!isMudamudiTargeted(kegiatan, mudamudi)) {
      return {
        success: false,
        error: "Muda-Mudi tidak termasuk sasaran kegiatan.",
      };
    }
  }

  // 6. Periksa apakah peserta sudah memiliki presensi.
  const { data: existingPresensi, error: presensiCheckError } = await supabase
    .from("presensi")
    .select("id")
    .eq("kegiatan_id", input.kegiatanId)
    .eq("mudamudi_id", input.mudamudiId)
    .maybeSingle();

  if (presensiCheckError) {
    console.error("Gagal memeriksa presensi:", presensiCheckError);

    return {
      success: false,
      error: "Gagal memeriksa status presensi.",
    };
  }

  if (existingPresensi) {
    return {
      success: false,
      alreadyPresent: true,
      error: "Muda-Mudi tersebut sudah memiliki presensi pada kegiatan ini.",
    };
  }

  // 7. Siapkan data presensi.
  const waktuCheckin =
    input.status === "hadir" || input.status === "terlambat"
      ? new Date().toISOString()
      : null;

  const keterangan = input.keterangan?.trim().slice(0, 500) || null;

  // 8. Simpan presensi manual.
  const { data: presensi, error: insertError } = await supabase
    .from("presensi")
    .insert({
      kegiatan_id: input.kegiatanId,
      mudamudi_id: input.mudamudiId,
      waktu_checkin: waktuCheckin,
      status: input.status,
      metode: "manual",
      keterangan,
    })
    .select(
      "id, kegiatan_id, mudamudi_id, waktu_checkin, status, metode, keterangan",
    )
    .single();

  if (insertError) {
    console.error("Gagal menyimpan presensi manual:", insertError);

    if (insertError.code === "23505") {
      return {
        success: false,
        alreadyPresent: true,
        error: "Muda-Mudi tersebut sudah memiliki presensi pada kegiatan ini.",
      };
    }

    return {
      success: false,
      error: "Presensi manual gagal disimpan.",
    };
  }

  // 9. Kembalikan data presensi.
  return {
    success: true,
    data: {
      presensiId: presensi.id,
      kegiatanId: presensi.kegiatan_id,
      mudamudiId: presensi.mudamudi_id,
      waktuCheckin: presensi.waktu_checkin,
      status: presensi.status as PresensiStatus,
      metode: "manual" as const,
      keterangan: presensi.keterangan,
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
