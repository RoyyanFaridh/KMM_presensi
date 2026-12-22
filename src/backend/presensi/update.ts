"use server";

import { requireAdmin } from "../auth/admin";
import { createClient } from "../supabase/server";
import { isMudamudiTargeted } from "./target";
import type { PresensiStatus } from "./types";

type UpdatePresensiStatusInput = {
  presensiId: number | null;
  kegiatanId: number;
  mudamudiId: number;
  status: PresensiStatus;
  keterangan?: string | null;
};

type AdminAccess = Awaited<ReturnType<typeof requireAdmin>>;

type KegiatanAccess = {
  id: number;
  desa: string[] | null;
  kelompok: string[] | null;
  asal_peserta: ("Umum" | "Pondok")[] | null;
  kelas: string[] | null;
  jenjang: string[] | null;
  jenis_kelamin: string | null;
  target_frozen_at: string | null;
};

type MudamudiAccess = {
  id: number;
  desa: string | null;
  kelompok: string | null;
  asal_peserta: "Umum" | "Pondok";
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
  kegiatan: KegiatanAccess,
  admin: AdminAccess,
): boolean {
  if (admin.isSuperAdmin) {
    return true;
  }

  return (
    admin.desa !== null &&
    Array.isArray(kegiatan.desa) &&
    kegiatan.desa.length > 0 &&
    kegiatan.desa.every((desa) => desa === admin.desa)
  );
}

function canAccessMudamudi(
  mudamudi: MudamudiAccess,
  admin: AdminAccess,
): boolean {
  if (admin.isSuperAdmin) {
    return true;
  }

  // Pondok hanya dapat diakses oleh admin daerah/superadmin.
  if (mudamudi.asal_peserta === "Pondok") {
    return false;
  }

  // Admin desa hanya dapat mengakses peserta Umum dari desanya.
  return (
    admin.desa !== null &&
    mudamudi.desa !== null &&
    mudamudi.desa === admin.desa
  );
}

function normalizeKeterangan(keterangan?: string | null): string | null {
  const value = keterangan?.trim() || null;

  return value ? value.slice(0, 500) : null;
}

function getWaktuCheckin(
  status: PresensiStatus,
  existingStatus?: PresensiStatus,
  existingWaktu?: string | null,
): string | null {
  if (status !== "hadir" && status !== "terlambat") {
    return null;
  }

  if (
    (existingStatus === "hadir" || existingStatus === "terlambat") &&
    existingWaktu
  ) {
    return existingWaktu;
  }

  return new Date().toISOString();
}

async function validateTarget(
  supabase: Awaited<ReturnType<typeof createClient>>,
  kegiatanId: number,
  mudamudiId: number,
  admin: AdminAccess,
) {
  // Ambil konfigurasi sasaran kegiatan.
  const { data: kegiatan, error: kegiatanError } = await supabase
    .from("kegiatan")
    .select(
      "id, desa, kelompok, asal_peserta, kelas, jenjang, jenis_kelamin, target_frozen_at",
    )
    .eq("id", kegiatanId)
    .maybeSingle();

  if (kegiatanError) {
    console.error("Gagal mengambil sasaran kegiatan:", kegiatanError);

    return {
      valid: false as const,
      error: "Gagal memeriksa sasaran kegiatan.",
    };
  }

  if (!kegiatan) {
    return {
      valid: false as const,
      error: "Kegiatan tidak ditemukan atau tidak memiliki akses.",
    };
  }

  const kegiatanAccess = kegiatan as KegiatanAccess;

  // Periksa akses admin terhadap kegiatan.
  if (!canAccessKegiatan(kegiatanAccess, admin)) {
    return {
      valid: false as const,
      error: "Kamu tidak memiliki akses ke kegiatan ini.",
    };
  }

  // Jika target sudah dibekukan, gunakan snapshot.
  // Perubahan data peserta atau konfigurasi target setelah pembekuan
  // tidak mengubah daftar peserta yang berhak mengikuti kegiatan.
  if (kegiatanAccess.target_frozen_at) {
    const { data: snapshot, error: snapshotError } = await supabase
      .from("kegiatan_mudamudi")
      .select("mudamudi_id, desa_snapshot")
      .eq("kegiatan_id", kegiatanId)
      .eq("mudamudi_id", mudamudiId)
      .maybeSingle();

    if (snapshotError) {
      console.error("Gagal mengambil snapshot sasaran:", snapshotError);

      return {
        valid: false as const,
        error: "Gagal memeriksa sasaran kegiatan.",
      };
    }

    if (!snapshot) {
      return {
        valid: false as const,
        error: "Muda-Mudi tidak termasuk sasaran kegiatan.",
      };
    }

    // Admin desa hanya boleh mengakses snapshot peserta Umum
    // yang berasal dari desanya. Snapshot Pondok memiliki desa null.
    if (
      !admin.isSuperAdmin &&
      (admin.desa === null || snapshot.desa_snapshot !== admin.desa)
    ) {
      return {
        valid: false as const,
        error: "Kamu tidak memiliki akses ke data Muda-Mudi ini.",
      };
    }

    return {
      valid: true as const,
    };
  }

  // Jika target belum dibekukan, periksa data peserta terbaru.
  const { data: mudamudi, error: mudamudiError } = await supabase
    .from("mudamudi")
    .select("id, desa, kelompok, asal_peserta, kelas, jenjang, jenis_kelamin")
    .eq("id", mudamudiId)
    .is("deleted_at", null)
    .maybeSingle();

  if (mudamudiError) {
    console.error("Gagal mengambil data Muda-Mudi:", mudamudiError);

    return {
      valid: false as const,
      error: "Gagal memeriksa data Muda-Mudi.",
    };
  }

  if (!mudamudi) {
    return {
      valid: false as const,
      error: "Muda-Mudi tidak ditemukan atau tidak memiliki akses.",
    };
  }

  const mudamudiAccess = mudamudi as MudamudiAccess;

  // Periksa hak akses peserta.
  if (!canAccessMudamudi(mudamudiAccess, admin)) {
    return {
      valid: false as const,
      error: "Kamu tidak memiliki akses ke data Muda-Mudi ini.",
    };
  }

  // Periksa apakah peserta memenuhi sasaran kegiatan.
  if (!isMudamudiTargeted(kegiatanAccess, mudamudiAccess)) {
    return {
      valid: false as const,
      error: "Muda-Mudi tidak termasuk sasaran kegiatan.",
    };
  }

  return {
    valid: true as const,
  };
}

export async function updatePresensiStatus(input: UpdatePresensiStatusInput) {
  const admin = await requireAdmin();
  const supabase = await createClient();

  // Validasi input.
  if (
    input.presensiId !== null &&
    (!Number.isInteger(input.presensiId) || input.presensiId <= 0)
  ) {
    return {
      success: false,
      error: "Presensi tidak valid.",
    };
  }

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

  // Validasi akses dan sasaran peserta.
  const targetValidation = await validateTarget(
    supabase,
    input.kegiatanId,
    input.mudamudiId,
    admin,
  );

  if (!targetValidation.valid) {
    return {
      success: false,
      error: targetValidation.error,
    };
  }

  const keterangan = normalizeKeterangan(input.keterangan);

  // ==========================================
  // UPDATE BERDASARKAN ID PRESENSI
  // ==========================================
  if (input.presensiId !== null) {
    const { data: existingPresensi, error: checkError } = await supabase
      .from("presensi")
      .select(
        "id, kegiatan_id, mudamudi_id, waktu_checkin, status, metode, keterangan",
      )
      .eq("id", input.presensiId)
      .maybeSingle();

    if (checkError) {
      console.error("Gagal memeriksa presensi:", checkError);

      return {
        success: false,
        error: "Gagal memeriksa data presensi.",
      };
    }

    if (!existingPresensi) {
      return {
        success: false,
        error: "Data presensi tidak ditemukan atau tidak memiliki akses.",
      };
    }

    if (
      existingPresensi.kegiatan_id !== input.kegiatanId ||
      existingPresensi.mudamudi_id !== input.mudamudiId
    ) {
      return {
        success: false,
        error: "Data presensi tidak sesuai dengan peserta atau kegiatan.",
      };
    }

    const waktuCheckin = getWaktuCheckin(
      input.status,
      existingPresensi.status as PresensiStatus,
      existingPresensi.waktu_checkin,
    );

    const { data: updatedPresensi, error: updateError } = await supabase
      .from("presensi")
      .update({
        status: input.status,
        waktu_checkin: waktuCheckin,
        keterangan,
      })
      .eq("id", input.presensiId)
      .select(
        "id, kegiatan_id, mudamudi_id, waktu_checkin, status, metode, keterangan",
      )
      .maybeSingle();

    if (updateError) {
      console.error("Gagal memperbarui presensi:", updateError);

      return {
        success: false,
        error: "Status dan keterangan gagal diperbarui.",
      };
    }

    if (!updatedPresensi) {
      return {
        success: false,
        error: "Presensi tidak dapat diperbarui atau tidak memiliki akses.",
      };
    }

    return {
      success: true,
      data: {
        presensiId: updatedPresensi.id,
        kegiatanId: updatedPresensi.kegiatan_id,
        mudamudiId: updatedPresensi.mudamudi_id,
        waktuCheckin: updatedPresensi.waktu_checkin,
        status: updatedPresensi.status as PresensiStatus,
        metode: updatedPresensi.metode,
        keterangan: updatedPresensi.keterangan,
      },
    };
  }

  // ==========================================
  // CARI PRESENSI BERDASARKAN PESERTA + KEGIATAN
  // ==========================================
  const { data: existingByParticipant, error: existingError } = await supabase
    .from("presensi")
    .select(
      "id, kegiatan_id, mudamudi_id, waktu_checkin, status, metode, keterangan",
    )
    .eq("kegiatan_id", input.kegiatanId)
    .eq("mudamudi_id", input.mudamudiId)
    .maybeSingle();

  if (existingError) {
    console.error("Gagal memeriksa presensi peserta:", existingError);

    return {
      success: false,
      error: "Gagal memeriksa data presensi peserta.",
    };
  }

  // Jika presensi sudah ada, perbarui statusnya.
  if (existingByParticipant) {
    const waktuCheckin = getWaktuCheckin(
      input.status,
      existingByParticipant.status as PresensiStatus,
      existingByParticipant.waktu_checkin,
    );

    const { data: updatedPresensi, error: updateError } = await supabase
      .from("presensi")
      .update({
        status: input.status,
        waktu_checkin: waktuCheckin,
        keterangan,
      })
      .eq("id", existingByParticipant.id)
      .select(
        "id, kegiatan_id, mudamudi_id, waktu_checkin, status, metode, keterangan",
      )
      .maybeSingle();

    if (updateError) {
      console.error("Gagal memperbarui presensi peserta:", updateError);

      return {
        success: false,
        error: "Status dan keterangan gagal diperbarui.",
      };
    }

    if (!updatedPresensi) {
      return {
        success: false,
        error: "Presensi tidak dapat diperbarui atau tidak memiliki akses.",
      };
    }

    return {
      success: true,
      data: {
        presensiId: updatedPresensi.id,
        kegiatanId: updatedPresensi.kegiatan_id,
        mudamudiId: updatedPresensi.mudamudi_id,
        waktuCheckin: updatedPresensi.waktu_checkin,
        status: updatedPresensi.status as PresensiStatus,
        metode: updatedPresensi.metode,
        keterangan: updatedPresensi.keterangan,
      },
    };
  }

  // ==========================================
  // BUAT PRESENSI MANUAL BARU
  // ==========================================
  const waktuCheckin = getWaktuCheckin(input.status);

  const { data: newPresensi, error: insertError } = await supabase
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
    .maybeSingle();

  if (insertError) {
    console.error("Gagal membuat presensi manual:", insertError);

    if (insertError.code === "23505") {
      return {
        success: false,
        error: "Peserta sudah memiliki presensi pada kegiatan ini.",
      };
    }

    return {
      success: false,
      error: "Presensi manual gagal dibuat.",
    };
  }

  if (!newPresensi) {
    return {
      success: false,
      error: "Presensi manual gagal dibuat atau tidak memiliki akses.",
    };
  }

  return {
    success: true,
    data: {
      presensiId: newPresensi.id,
      kegiatanId: newPresensi.kegiatan_id,
      mudamudiId: newPresensi.mudamudi_id,
      waktuCheckin: newPresensi.waktu_checkin,
      status: newPresensi.status as PresensiStatus,
      metode: newPresensi.metode,
      keterangan: newPresensi.keterangan,
    },
  };
}
