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
  desa: string;
  kelompok: string;
  asal_peserta: AsalPeserta;
  kelas: string;
  jenjang: string | null;
  jenis_kelamin: string | null;
};

const VALID_STATUSES: PresensiStatus[] = [
  "hadir",
  "terlambat",
  "izin",
  "sakit",
  "alpa",
];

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

export async function createManualPresensi(input: ManualPresensiInput) {
  const admin = await requireAdmin();
  const supabase = await createClient();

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

  if (!canAccessKegiatan(kegiatan, admin.desa, admin.isSuperAdmin)) {
    return {
      success: false,
      error: "Kamu tidak memiliki akses ke kegiatan ini.",
    };
  }

  let mudamudi: MudamudiPresensi;

  // Target sudah dibekukan: gunakan snapshot peserta.
  if (kegiatan.target_frozen_at) {
    const { data: snapshot, error: snapshotError } = await supabase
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

    if (!snapshot) {
      return {
        success: false,
        error: "Muda-Mudi tidak termasuk sasaran kegiatan.",
      };
    }

    if (!admin.isSuperAdmin && snapshot.desa_snapshot !== admin.desa) {
      return {
        success: false,
        error: "Kamu tidak memiliki akses ke data Muda-Mudi ini.",
      };
    }

    if (
      snapshot.asal_peserta_snapshot !== "Umum" &&
      snapshot.asal_peserta_snapshot !== "Pondok"
    ) {
      console.error("Asal peserta pada snapshot tidak valid:", {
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
      desa: snapshot.desa_snapshot ?? "",
      kelompok: snapshot.kelompok_snapshot ?? "",
      asal_peserta: snapshot.asal_peserta_snapshot,
      kelas: snapshot.kelas_snapshot ?? "",
      jenjang: snapshot.jenjang_snapshot ?? null,
      jenis_kelamin: snapshot.jenis_kelamin_snapshot,
    };
  } else {
    // Target belum dibekukan: gunakan data Muda-Mudi terbaru.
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

    if (!admin.isSuperAdmin && currentMudamudi.desa !== admin.desa) {
      return {
        success: false,
        error: "Kamu tidak memiliki akses ke data Muda-Mudi ini.",
      };
    }

    if (
      currentMudamudi.asal_peserta !== "Umum" &&
      currentMudamudi.asal_peserta !== "Pondok"
    ) {
      return {
        success: false,
        error: "Data asal peserta tidak valid.",
      };
    }

    if (!isMudamudiTargeted(kegiatan, currentMudamudi)) {
      return {
        success: false,
        error: "Muda-Mudi tidak termasuk sasaran kegiatan.",
      };
    }

    mudamudi = currentMudamudi as MudamudiPresensi;
  }

  // Cek apakah peserta sudah memiliki presensi pada kegiatan ini.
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
