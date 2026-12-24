"use server";

import { createAdminClient } from "../supabase/admin";
import { requireAdmin } from "../auth/admin";
import { isKegiatanAktif, buildDateTime } from "./helpers";
import { type TargetFailureReason } from "./target";
import type { PresensiStatus, PresensiMetode } from "./types";

const HADIR_TOLERANCE_MINUTES = 40;

const MUDA_MUDI_QR_PREFIXES = [
  "SIKEMA:MUDA_MUDI:",
  "KMM_PANDAK:MUDA_MUDI:",
  "SIKEMA:JAMAAH:",
  "KMM_PANDAK:JAMAAH:",
] as const;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type AsalPeserta = "Umum" | "Pondok";

export type KategoriKegiatan = "peserta" | "panitia";

type Kegiatan = {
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
};

type Mudamudi = {
  id: number;
  nama: string;
  desa: string;
  kelompok: string;
  asal_peserta: AsalPeserta;
  kelas: string;
  jenjang: string | null;
  jenis_kelamin: string | null;
  tahun_lahir: number | null;
};

type ParsedQR = {
  qrId: string;
  prefix: string;
};

export type ScanMudamudiQRResult =
  | {
      success: true;
      type: "success";
      message: string;
      presensiId: number;
      waktuCheckin: string;
      status: PresensiStatus;
      metode: PresensiMetode;
      kategori: KategoriKegiatan;
      sie: string | null;
      kegiatan: Kegiatan;
      mudamudi: Mudamudi;
    }
  | {
      success: false;
      type:
        | "invalid_qr"
        | "mudamudi_not_found"
        | "kegiatan_not_found"
        | "kegiatan_inactive"
        | "not_target"
        | "already_present"
        | "not_authorized"
        | "database_error";
      message: string;
      failureReasons?: TargetFailureReason[];
      kategori?: KategoriKegiatan;
      sie?: string | null;
      mudamudi?: Mudamudi;
      kegiatan?: Kegiatan;
    };

type KegiatanMembership = {
  kategori: KategoriKegiatan;
  sie: string | null;
};

function parseMudamudiQR(qrText: string): ParsedQR | null {
  const normalizedText = qrText.trim();

  const matchedPrefix = MUDA_MUDI_QR_PREFIXES.find((prefix) =>
    normalizedText.startsWith(prefix),
  );

  if (!matchedPrefix) {
    console.warn("[SIKEMA QR] Prefix tidak dikenali", {
      textLength: normalizedText.length,
      availablePrefixes: MUDA_MUDI_QR_PREFIXES,
    });

    return null;
  }

  const qrId = normalizedText.slice(matchedPrefix.length);

  if (!UUID_REGEX.test(qrId)) {
    console.warn("[SIKEMA QR] Format UUID tidak valid", {
      prefix: matchedPrefix,
      qrIdLength: qrId.length,
      uuidValid: false,
    });

    return null;
  }

  return {
    qrId,
    prefix: matchedPrefix,
  };
}

function determinePresensiStatus(
  tanggalMulai: string,
  jamMulai: string,
  waktuCheckin: Date,
): PresensiStatus {
  const waktuMulai = buildDateTime(tanggalMulai, jamMulai);

  const batasHadir = new Date(
    waktuMulai.getTime() + HADIR_TOLERANCE_MINUTES * 60 * 1000,
  );

  return waktuCheckin.getTime() <= batasHadir.getTime() ? "hadir" : "terlambat";
}

function canAccessKegiatan(
  kegiatan: Kegiatan,
  desaAdmin: string | null,
  isSuperAdmin: boolean,
): boolean {
  if (isSuperAdmin) {
    return true;
  }

  if (!desaAdmin || !Array.isArray(kegiatan.desa)) {
    return false;
  }

  return (
    kegiatan.desa.length > 0 &&
    kegiatan.desa.every(
      (desa) => typeof desa === "string" && desa === desaAdmin,
    )
  );
}

function canAccessMudamudi(
  mudamudi: Pick<Mudamudi, "desa">,
  desaAdmin: string | null,
  isSuperAdmin: boolean,
): boolean {
  return isSuperAdmin || (Boolean(desaAdmin) && mudamudi.desa === desaAdmin);
}

async function getKegiatanByIdInternal(
  kegiatanId: number,
): Promise<Kegiatan | null> {
  if (!Number.isInteger(kegiatanId) || kegiatanId <= 0) {
    return null;
  }

  const supabase = createAdminClient();

  const { data, error } = await supabase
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
        jenis_kelamin
      `,
    )
    .eq("id", kegiatanId)
    .maybeSingle();

  if (error) {
    console.error("[getKegiatanByIdInternal] Database error:", error);
    return null;
  }

  return data as Kegiatan | null;
}

export async function getKegiatanById(
  kegiatanId: number,
): Promise<Kegiatan | null> {
  const { profile, isSuperAdmin } = await requireAdmin();

  const kegiatan = await getKegiatanByIdInternal(kegiatanId);

  if (!kegiatan) {
    return null;
  }

  if (!canAccessKegiatan(kegiatan, profile.desa, isSuperAdmin)) {
    return null;
  }

  return kegiatan;
}

/**
 * Memeriksa kategori keanggotaan Muda-Mudi dalam kegiatan.
 *
 * Peserta:
 * - Harus terdaftar di kegiatan_mudamudi.
 *
 * Panitia:
 * - Harus terdaftar di kegiatan_panitia.
 * - Tidak wajib memenuhi filter sasaran peserta.
 *
 * Satu anggota tidak boleh berada di dua kategori sekaligus.
 */
async function getKegiatanMembership(
  kegiatanId: number,
  mudamudiId: number,
): Promise<
  | { success: true; data: KegiatanMembership }
  | { success: false; type: "not_member" | "duplicate" | "database_error" }
> {
  const supabase = createAdminClient();

  const [
    { data: pesertaData, error: pesertaError },
    { data: panitiaData, error: panitiaError },
  ] = await Promise.all([
    supabase
      .from("kegiatan_mudamudi")
      .select("mudamudi_id")
      .eq("kegiatan_id", kegiatanId)
      .eq("mudamudi_id", mudamudiId)
      .maybeSingle(),

    supabase
      .from("kegiatan_panitia")
      .select("mudamudi_id, sie")
      .eq("kegiatan_id", kegiatanId)
      .eq("mudamudi_id", mudamudiId)
      .maybeSingle(),
  ]);

  if (pesertaError || panitiaError) {
    console.error("[getKegiatanMembership] Database error:", {
      pesertaError,
      panitiaError,
    });

    return {
      success: false,
      type: "database_error",
    };
  }

  const isPeserta = Boolean(pesertaData);
  const isPanitia = Boolean(panitiaData);

  if (isPeserta && isPanitia) {
    console.error("[getKegiatanMembership] Duplicate membership:", {
      kegiatanId,
      mudamudiId,
    });

    return {
      success: false,
      type: "duplicate",
    };
  }

  if (!isPeserta && !isPanitia) {
    return {
      success: false,
      type: "not_member",
    };
  }

  return {
    success: true,
    data: {
      kategori: panitiaData ? "panitia" : "peserta",
      sie: panitiaData?.sie ?? null,
    },
  };
}

export async function scanMudamudiQR(
  qrText: string,
  kegiatanId: number,
): Promise<ScanMudamudiQRResult> {
  const { profile, isSuperAdmin } = await requireAdmin();

  if (typeof qrText !== "string" || !qrText.trim()) {
    return {
      success: false,
      type: "invalid_qr",
      message: "QR Code tidak terbaca.",
    };
  }

  if (!Number.isInteger(kegiatanId) || kegiatanId <= 0) {
    return {
      success: false,
      type: "kegiatan_not_found",
      message: "Kegiatan tidak valid.",
    };
  }

  const normalizedQR = qrText.trim();

  console.log("[SIKEMA QR BACKEND] Scan diterima", {
    textLength: normalizedQR.length,
    prefixes: MUDA_MUDI_QR_PREFIXES.map((prefix) => ({
      prefix,
      matched: normalizedQR.startsWith(prefix),
    })),
  });

  const parsedQR = parseMudamudiQR(normalizedQR);

  if (!parsedQR) {
    return {
      success: false,
      type: "invalid_qr",
      message: "Format QR tidak sesuai. Periksa format QR kartu anggota.",
    };
  }

  const { qrId, prefix } = parsedQR;

  console.log("[SIKEMA QR BACKEND] QR berhasil divalidasi", {
    prefix,
    uuidValid: true,
  });

  const supabase = createAdminClient();

  const [
    { data: kegiatanData, error: kegiatanError },
    { data: mudamudiData, error: mudamudiError },
  ] = await Promise.all([
    supabase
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
          jenis_kelamin
        `,
      )
      .eq("id", kegiatanId)
      .maybeSingle(),

    supabase
      .from("mudamudi")
      .select(
        `
          id,
          nama,
          desa,
          kelompok,
          asal_peserta,
          kelas,
          jenjang,
          jenis_kelamin,
          tahun_lahir
        `,
      )
      .eq("qr_id", qrId)
      .is("deleted_at", null)
      .maybeSingle(),
  ]);

  if (kegiatanError) {
    console.error("[scanMudamudiQR] Kegiatan lookup error:", kegiatanError);

    return {
      success: false,
      type: "database_error",
      message: "Terjadi kesalahan saat mencari kegiatan.",
    };
  }

  if (!kegiatanData) {
    return {
      success: false,
      type: "kegiatan_not_found",
      message: "Kegiatan tidak ditemukan.",
    };
  }

  const kegiatan = kegiatanData as Kegiatan;

  if (!canAccessKegiatan(kegiatan, profile.desa, isSuperAdmin)) {
    return {
      success: false,
      type: "not_authorized",
      message: "Kamu tidak memiliki akses untuk presensi kegiatan ini.",
    };
  }

  if (mudamudiError) {
    console.error("[scanMudamudiQR] Mudamudi lookup error:", mudamudiError);

    return {
      success: false,
      type: "database_error",
      message: "Terjadi kesalahan saat mencari data Muda-Mudi.",
    };
  }

  if (!mudamudiData) {
    console.warn("[SIKEMA QR] QR ID tidak ditemukan di database", {
      qrId,
    });

    return {
      success: false,
      type: "mudamudi_not_found",
      message: "QR Code tidak terdaftar pada data Muda-Mudi.",
    };
  }

  const mudamudi = mudamudiData as Mudamudi;

  if (!canAccessMudamudi(mudamudi, profile.desa, isSuperAdmin)) {
    return {
      success: false,
      type: "not_authorized",
      message: "Kamu tidak memiliki akses untuk memproses peserta ini.",
    };
  }

  if (
    !isKegiatanAktif(
      kegiatan.tanggal_mulai,
      kegiatan.tanggal_selesai,
      kegiatan.jam_mulai,
      kegiatan.jam_selesai,
    )
  ) {
    return {
      success: false,
      type: "kegiatan_inactive",
      message: "Kegiatan belum dimulai atau sudah selesai.",
      kegiatan,
      mudamudi,
    };
  }

  // Validasi keanggotaan kegiatan.
  const membership = await getKegiatanMembership(kegiatanId, mudamudi.id);

  if (!membership.success) {
    if (membership.type === "not_member") {
      return {
        success: false,
        type: "not_target",
        message:
          "Muda-Mudi tidak terdaftar sebagai peserta maupun panitia kegiatan.",
        kegiatan,
        mudamudi,
      };
    }

    return {
      success: false,
      type: "database_error",
      message:
        membership.type === "duplicate"
          ? "Data keanggotaan ganda. Hubungi administrator."
          : "Gagal memeriksa keanggotaan kegiatan.",
      kegiatan,
      mudamudi,
    };
  }

  const { kategori, sie } = membership.data;

  // Cek apakah anggota sudah presensi.
  const { data: existingPresensi, error: existingError } = await supabase
    .from("presensi")
    .select("id")
    .eq("kegiatan_id", kegiatanId)
    .eq("mudamudi_id", mudamudi.id)
    .maybeSingle();

  if (existingError) {
    console.error(
      "[scanMudamudiQR] Existing presensi lookup error:",
      existingError,
    );

    return {
      success: false,
      type: "database_error",
      message: "Terjadi kesalahan saat mengecek presensi.",
      kategori,
      sie,
      kegiatan,
      mudamudi,
    };
  }

  if (existingPresensi) {
    return {
      success: false,
      type: "already_present",
      message: `${mudamudi.nama} sudah melakukan presensi.`,
      kategori,
      sie,
      kegiatan,
      mudamudi,
    };
  }

  const waktuCheckin = new Date();

  const status = determinePresensiStatus(
    kegiatan.tanggal_mulai,
    kegiatan.jam_mulai,
    waktuCheckin,
  );

  const { data: presensiData, error: presensiError } = await supabase
    .from("presensi")
    .insert({
      kegiatan_id: kegiatanId,
      mudamudi_id: mudamudi.id,
      waktu_checkin: waktuCheckin.toISOString(),
      status,
      metode: "qr",
      keterangan: null,
    })
    .select("id")
    .single();

  if (presensiError) {
    if (presensiError.code === "23505") {
      return {
        success: false,
        type: "already_present",
        message: `${mudamudi.nama} sudah melakukan presensi.`,
        kategori,
        sie,
        kegiatan,
        mudamudi,
      };
    }

    console.error("[scanMudamudiQR] Insert presensi error:", presensiError);

    return {
      success: false,
      type: "database_error",
      message: "Presensi gagal disimpan. Silakan coba lagi.",
      kategori,
      sie,
      kegiatan,
      mudamudi,
    };
  }

  return {
    success: true,
    type: "success",
    message:
      status === "hadir"
        ? `${mudamudi.nama} berhasil melakukan presensi.`
        : `${mudamudi.nama} berhasil melakukan presensi terlambat.`,
    presensiId: presensiData.id,
    waktuCheckin: waktuCheckin.toISOString(),
    status,
    metode: "qr",
    kategori,
    sie,
    kegiatan,
    mudamudi,
  };
}
