"use server";

import { requireAdmin } from "../auth/admin";
import { createClient } from "../supabase/server";
import { isMudamudiTargeted } from "./target";

import type { PresensiStatus } from "./types";

type UpdatePresensiStatusInput = {
  presensiId: number | null;
  kegiatanId: number;
  mudamudiId: number;
  kegiatanSesiId?: number | null;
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

type PresensiRow = {
  id: number;
  kegiatan_id: number;
  mudamudi_id: number;
  kegiatan_sesi_id: number | null;
  waktu_checkin: string | null;
  status: PresensiStatus;
  metode: string;
  keterangan: string | null;
};

type KegiatanSesiRow = {
  id: number;
  kegiatan_id: number;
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

  if (mudamudi.asal_peserta === "Pondok") {
    return false;
  }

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

  if (!canAccessKegiatan(kegiatanAccess, admin)) {
    return {
      valid: false as const,
      error: "Kamu tidak memiliki akses ke kegiatan ini.",
    };
  }

  if (kegiatanAccess.target_frozen_at) {
    const { data: snapshot, error: snapshotError } = await supabase
      .from("kegiatan_mudamudi")
      .select("mudamudi_id, desa_snapshot, asal_peserta_snapshot")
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

    if (
      !admin.isSuperAdmin &&
      (admin.desa === null ||
        snapshot.desa_snapshot !== admin.desa ||
        snapshot.asal_peserta_snapshot !== "Umum")
    ) {
      return {
        valid: false as const,
        error: "Kamu tidak memiliki akses ke data Muda-Mudi ini.",
      };
    }

    return {
      valid: true as const,
      kegiatan: kegiatanAccess,
    };
  }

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

  if (!canAccessMudamudi(mudamudiAccess, admin)) {
    return {
      valid: false as const,
      error: "Kamu tidak memiliki akses ke data Muda-Mudi ini.",
    };
  }

  if (!isMudamudiTargeted(kegiatanAccess, mudamudiAccess)) {
    return {
      valid: false as const,
      error: "Muda-Mudi tidak termasuk sasaran kegiatan.",
    };
  }

  return {
    valid: true as const,
    kegiatan: kegiatanAccess,
  };
}

async function validatePanitia(
  supabase: Awaited<ReturnType<typeof createClient>>,
  kegiatanId: number,
  mudamudiId: number,
  admin: AdminAccess,
) {
  const { data: panitia, error } = await supabase
    .from("kegiatan_panitia")
    .select("mudamudi_id")
    .eq("kegiatan_id", kegiatanId)
    .eq("mudamudi_id", mudamudiId)
    .maybeSingle();

  if (error) {
    console.error("Gagal memeriksa panitia kegiatan:", error);

    return {
      valid: false as const,
      error: "Gagal memeriksa data panitia kegiatan.",
    };
  }

  if (!panitia) {
    return {
      valid: false as const,
      error: "Muda-Mudi tidak terdaftar sebagai panitia kegiatan.",
    };
  }

  if (admin.isSuperAdmin) {
    return {
      valid: true as const,
    };
  }

  const { data: mudamudi, error: mudamudiError } = await supabase
    .from("mudamudi")
    .select("id, desa, asal_peserta")
    .eq("id", mudamudiId)
    .maybeSingle();

  if (mudamudiError || !mudamudi) {
    console.error("Gagal memeriksa akses panitia:", mudamudiError);

    return {
      valid: false as const,
      error: "Gagal memeriksa akses data panitia.",
    };
  }

  if (mudamudi.asal_peserta !== "Umum" || mudamudi.desa !== admin.desa) {
    return {
      valid: false as const,
      error: "Kamu tidak memiliki akses ke data panitia ini.",
    };
  }

  return {
    valid: true as const,
  };
}

async function validateSesi(
  supabase: Awaited<ReturnType<typeof createClient>>,
  kegiatanId: number,
  kegiatanSesiId?: number | null,
) {
  const { data: sesiData, error: sesiError } = await supabase
    .from("kegiatan_sesi")
    .select("id, kegiatan_id")
    .eq("kegiatan_id", kegiatanId)
    .order("id", { ascending: true });

  if (sesiError) {
    console.error("Gagal mengambil sesi kegiatan:", sesiError);

    return {
      valid: false as const,
      error: "Gagal memeriksa sesi kegiatan.",
    };
  }

  const sesi = (sesiData ?? []) as KegiatanSesiRow[];

  if (sesi.length === 0) {
    if (kegiatanSesiId !== undefined && kegiatanSesiId !== null) {
      return {
        valid: false as const,
        error: "Kegiatan ini belum memiliki sesi presensi.",
      };
    }

    return {
      valid: true as const,
      kegiatanSesiId: null,
    };
  }

  if (kegiatanSesiId === undefined || kegiatanSesiId === null) {
    return {
      valid: false as const,
      error: "Pilih sesi presensi terlebih dahulu.",
    };
  }

  const selectedSesi = sesi.find((item) => item.id === kegiatanSesiId);

  if (!selectedSesi) {
    return {
      valid: false as const,
      error: "Sesi presensi tidak ditemukan pada kegiatan ini.",
    };
  }

  return {
    valid: true as const,
    kegiatanSesiId: selectedSesi.id,
  };
}

function buildSuccessData(row: PresensiRow) {
  return {
    presensiId: row.id,
    kegiatanId: row.kegiatan_id,
    mudamudiId: row.mudamudi_id,
    kegiatanSesiId: row.kegiatan_sesi_id,
    waktuCheckin: row.waktu_checkin,
    status: row.status,
    metode: row.metode,
    keterangan: row.keterangan,
  };
}

export async function updatePresensiStatus(input: UpdatePresensiStatusInput) {
  const admin = await requireAdmin();
  const supabase = await createClient();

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

  const sesiValidation = await validateSesi(
    supabase,
    input.kegiatanId,
    input.kegiatanSesiId,
  );

  if (!sesiValidation.valid) {
    return {
      success: false,
      error: sesiValidation.error,
    };
  }

  const targetValidation = await validateTarget(
    supabase,
    input.kegiatanId,
    input.mudamudiId,
    admin,
  );

  const panitiaValidation = targetValidation.valid
    ? await validatePanitia(supabase, input.kegiatanId, input.mudamudiId, admin)
    : null;

  if (!targetValidation.valid && !panitiaValidation?.valid) {
    return {
      success: false,
      error: targetValidation.error,
    };
  }

  if (targetValidation.valid && !panitiaValidation?.valid) {
    const { data: panitiaCheck, error: panitiaCheckError } = await supabase
      .from("kegiatan_panitia")
      .select("mudamudi_id")
      .eq("kegiatan_id", input.kegiatanId)
      .eq("mudamudi_id", input.mudamudiId)
      .maybeSingle();

    if (panitiaCheckError) {
      console.error("Gagal memeriksa kategori anggota:", panitiaCheckError);

      return {
        success: false,
        error: "Gagal memeriksa kategori anggota kegiatan.",
      };
    }

    if (panitiaCheck) {
      const validation = await validatePanitia(
        supabase,
        input.kegiatanId,
        input.mudamudiId,
        admin,
      );

      if (!validation.valid) {
        return {
          success: false,
          error: validation.error,
        };
      }
    }
  }

  const keterangan = normalizeKeterangan(input.keterangan);
  const kegiatanSesiId = sesiValidation.kegiatanSesiId;

  if (input.presensiId !== null) {
    const { data: existingPresensi, error: checkError } = await supabase
      .from("presensi")
      .select(
        "id, kegiatan_id, mudamudi_id, kegiatan_sesi_id, waktu_checkin, status, metode, keterangan",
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
      existingPresensi.mudamudi_id !== input.mudamudiId ||
      existingPresensi.kegiatan_sesi_id !== kegiatanSesiId
    ) {
      return {
        success: false,
        error:
          "Data presensi tidak sesuai dengan peserta, kegiatan, atau sesi.",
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
        "id, kegiatan_id, mudamudi_id, kegiatan_sesi_id, waktu_checkin, status, metode, keterangan",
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
      data: buildSuccessData(updatedPresensi as PresensiRow),
    };
  }

  let existingQuery = supabase
    .from("presensi")
    .select(
      "id, kegiatan_id, mudamudi_id, kegiatan_sesi_id, waktu_checkin, status, metode, keterangan",
    )
    .eq("kegiatan_id", input.kegiatanId)
    .eq("mudamudi_id", input.mudamudiId);

  if (kegiatanSesiId === null) {
    existingQuery = existingQuery.is("kegiatan_sesi_id", null);
  } else {
    existingQuery = existingQuery.eq("kegiatan_sesi_id", kegiatanSesiId);
  }

  const { data: existingPresensi, error: existingError } =
    await existingQuery.maybeSingle();

  if (existingError) {
    console.error("Gagal memeriksa presensi peserta:", existingError);

    return {
      success: false,
      error: "Gagal memeriksa data presensi peserta.",
    };
  }

  if (existingPresensi) {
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
      .eq("id", existingPresensi.id)
      .select(
        "id, kegiatan_id, mudamudi_id, kegiatan_sesi_id, waktu_checkin, status, metode, keterangan",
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
      data: buildSuccessData(updatedPresensi as PresensiRow),
    };
  }

  const waktuCheckin = getWaktuCheckin(input.status);

  const { data: newPresensi, error: insertError } = await supabase
    .from("presensi")
    .insert({
      kegiatan_id: input.kegiatanId,
      mudamudi_id: input.mudamudiId,
      kegiatan_sesi_id: kegiatanSesiId,
      waktu_checkin: waktuCheckin,
      status: input.status,
      metode: "manual",
      keterangan,
    })
    .select(
      "id, kegiatan_id, mudamudi_id, kegiatan_sesi_id, waktu_checkin, status, metode, keterangan",
    )
    .maybeSingle();

  if (insertError) {
    console.error("Gagal membuat presensi manual:", insertError);

    if (insertError.code === "23505") {
      return {
        success: false,
        error: "Peserta sudah memiliki presensi pada sesi ini.",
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
    data: buildSuccessData(newPresensi as PresensiRow),
  };
}
