"use server";

import { createAdminClient } from "../supabase/admin";
import { requireAdmin } from "../auth/admin";
import { isKegiatanAktif, buildDateTime } from "./helpers";
import { type TargetFailureReason } from "./target";
import type { PresensiStatus, PresensiMetode, KegiatanSesi } from "./types";

const HADIR_TOLERANCE_MINUTES = 40;
const SCAN_EARLY_MINUTES = 30;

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
export type PresensiScanMode = "hadir" | "izin";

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
  sesi?: KegiatanSesi[];
};

type Mudamudi = {
  id: number;
  nama: string;
  desa: string | null;
  kelompok: string | null;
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
      waktuCheckin: string | null;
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
    return null;
  }

  const qrId = normalizedText.slice(matchedPrefix.length);

  if (!UUID_REGEX.test(qrId)) {
    return null;
  }

  return {
    qrId,
    prefix: matchedPrefix,
  };
}

function determinePresensiStatus(
  waktuMulai: Date,
  waktuCheckin: Date,
): PresensiStatus {
  const batasHadir = new Date(
    waktuMulai.getTime() + HADIR_TOLERANCE_MINUTES * 60 * 1000,
  );

  return waktuCheckin.getTime() <= batasHadir.getTime() ? "hadir" : "terlambat";
}

function getKegiatanStartDateTime(kegiatan: Kegiatan): Date {
  return buildDateTime(kegiatan.tanggal_mulai, kegiatan.jam_mulai);
}

function getSesiScanWindow(sesi: KegiatanSesi) {
  const waktuMulai = new Date(sesi.mulai_at);
  const waktuSelesai = new Date(sesi.selesai_at);

  if (
    Number.isNaN(waktuMulai.getTime()) ||
    Number.isNaN(waktuSelesai.getTime()) ||
    waktuSelesai.getTime() <= waktuMulai.getTime()
  ) {
    return null;
  }

  const waktuBukaScan = new Date(
    waktuMulai.getTime() - SCAN_EARLY_MINUTES * 60 * 1000,
  );

  return {
    waktuMulai,
    waktuSelesai,
    waktuBukaScan,
  };
}

function isSesiAktifUntukScan(sesi: KegiatanSesi, now: Date): boolean {
  const window = getSesiScanWindow(sesi);

  if (!window) return false;

  return (
    now.getTime() >= window.waktuBukaScan.getTime() &&
    now.getTime() <= window.waktuSelesai.getTime()
  );
}

function getSesiScanFailureMessage(sesi: KegiatanSesi, now: Date): string {
  const window = getSesiScanWindow(sesi);

  if (!window) {
    return "Jadwal sesi tidak valid.";
  }

  if (now.getTime() < window.waktuBukaScan.getTime()) {
    return `Presensi sesi ${sesi.nama_sesi} belum dibuka. Presensi dibuka 30 menit sebelum sesi dimulai.`;
  }

  return `Presensi sesi ${sesi.nama_sesi} sudah ditutup.`;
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

  return kegiatan.desa.includes(desaAdmin);
}

function canAccessMudamudi(
  mudamudi: Pick<Mudamudi, "desa" | "asal_peserta">,
  desaAdmin: string | null,
  isSuperAdmin: boolean,
): boolean {
  if (isSuperAdmin) {
    return true;
  }

  if (mudamudi.asal_peserta === "Pondok") {
    return false;
  }

  return Boolean(desaAdmin) && mudamudi.desa === desaAdmin;
}

async function getSesiKegiatan(
  kegiatanId: number,
): Promise<{ data: KegiatanSesi[] | null; error: boolean }> {
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("kegiatan_sesi")
    .select(
      `
        id,
        kegiatan_id,
        nama_sesi,
        urutan,
        mulai_at,
        selesai_at,
        created_at,
        updated_at
      `,
    )
    .eq("kegiatan_id", kegiatanId)
    .order("urutan", { ascending: true });

  if (error) {
    console.error("[getSesiKegiatan] Database error:", error);

    return {
      data: null,
      error: true,
    };
  }

  return {
    data: (data ?? []) as KegiatanSesi[],
    error: false,
  };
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

  if (!data) {
    return null;
  }

  const { data: sesi, error: sesiError } = await getSesiKegiatan(kegiatanId);

  if (sesiError || !sesi) {
    return null;
  }

  return {
    ...(data as Omit<Kegiatan, "sesi">),
    sesi,
  };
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
      kategori: isPanitia ? "panitia" : "peserta",
      sie: panitiaData?.sie ?? null,
    },
  };
}

export async function scanMudamudiQR(
  qrText: string,
  kegiatanId: number,
  kegiatanSesiId?: number | null,
  presensiMode: PresensiScanMode = "hadir",
): Promise<ScanMudamudiQRResult> {
  const { profile, isSuperAdmin } = await requireAdmin();

  if (presensiMode !== "hadir" && presensiMode !== "izin") {
    return {
      success: false,
      type: "database_error",
      message: "Mode presensi tidak valid.",
    };
  }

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

  if (
    kegiatanSesiId !== undefined &&
    kegiatanSesiId !== null &&
    (!Number.isInteger(kegiatanSesiId) || kegiatanSesiId <= 0)
  ) {
    return {
      success: false,
      type: "kegiatan_inactive",
      message: "Sesi presensi tidak valid.",
    };
  }

  const parsedQR = parseMudamudiQR(qrText);

  if (!parsedQR) {
    return {
      success: false,
      type: "invalid_qr",
      message: "Format QR tidak sesuai. Periksa format QR kartu anggota.",
    };
  }

  const { qrId } = parsedQR;
  const supabase = createAdminClient();

  const [
    { data: kegiatanData, error: kegiatanError },
    { data: mudamudiData, error: mudamudiError },
    { data: sesiData, error: sesiError },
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

    supabase
      .from("kegiatan_sesi")
      .select(
        `
          id,
          kegiatan_id,
          nama_sesi,
          urutan,
          mulai_at,
          selesai_at,
          created_at,
          updated_at
        `,
      )
      .eq("kegiatan_id", kegiatanId)
      .order("urutan", { ascending: true }),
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

  if (sesiError) {
    console.error("[scanMudamudiQR] Sesi lookup error:", sesiError);

    return {
      success: false,
      type: "database_error",
      message: "Terjadi kesalahan saat memuat sesi presensi.",
    };
  }

  const kegiatan: Kegiatan = {
    ...(kegiatanData as Omit<Kegiatan, "sesi">),
    sesi: (sesiData ?? []) as KegiatanSesi[],
  };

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
    return {
      success: false,
      type: "mudamudi_not_found",
      message: "QR Code tidak terdaftar pada data Muda-Mudi.",
    };
  }

  const mudamudi = mudamudiData as Mudamudi;

  // Periksa keanggotaan terlebih dahulu agar kategori peserta/panitia
  // diketahui sebelum aturan akses anggota diterapkan.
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

  // Panitia hanya boleh melakukan presensi melalui superadmin.
  if (kategori === "panitia" && !isSuperAdmin) {
    return {
      success: false,
      type: "not_authorized",
      message: "QR Panitia hanya dapat diproses oleh superadmin.",
      kategori,
      sie,
      kegiatan,
      mudamudi,
    };
  }

  // Peserta tetap mengikuti pembatasan akses berdasarkan desa.
  // Peserta Pondok hanya dapat diproses oleh superadmin.
  if (
    kategori === "peserta" &&
    !canAccessMudamudi(mudamudi, profile.desa, isSuperAdmin)
  ) {
    return {
      success: false,
      type: "not_authorized",
      message: "Kamu tidak memiliki akses untuk memproses peserta ini.",
      kategori,
      sie,
      kegiatan,
      mudamudi,
    };
  }

  const sesiKegiatan = kegiatan.sesi ?? [];
  const menggunakanSesi = sesiKegiatan.length > 0;

  let sesiTerpilih: KegiatanSesi | null = null;
  let waktuMulaiPresensi: Date;

  if (menggunakanSesi) {
    if (kegiatanSesiId == null) {
      return {
        success: false,
        type: "kegiatan_inactive",
        message: "Pilih sesi presensi terlebih dahulu.",
        kategori,
        sie,
        kegiatan,
        mudamudi,
      };
    }

    sesiTerpilih =
      sesiKegiatan.find((item) => item.id === kegiatanSesiId) ?? null;

    if (!sesiTerpilih) {
      return {
        success: false,
        type: "kegiatan_inactive",
        message: "Sesi tidak ditemukan pada kegiatan ini.",
        kategori,
        sie,
        kegiatan,
        mudamudi,
      };
    }

    const waktuSekarang = new Date();

    if (!isSesiAktifUntukScan(sesiTerpilih, waktuSekarang)) {
      return {
        success: false,
        type: "kegiatan_inactive",
        message: getSesiScanFailureMessage(sesiTerpilih, waktuSekarang),
        kategori,
        sie,
        kegiatan,
        mudamudi,
      };
    }

    waktuMulaiPresensi = new Date(sesiTerpilih.mulai_at);
  } else {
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
        kategori,
        sie,
        kegiatan,
        mudamudi,
      };
    }

    waktuMulaiPresensi = getKegiatanStartDateTime(kegiatan);
  }

  if (Number.isNaN(waktuMulaiPresensi.getTime())) {
    return {
      success: false,
      type: "database_error",
      message: "Jadwal mulai presensi tidak valid.",
      kategori,
      sie,
      kegiatan,
      mudamudi,
    };
  }

  let existingQuery = supabase
    .from("presensi")
    .select("id")
    .eq("kegiatan_id", kegiatanId)
    .eq("mudamudi_id", mudamudi.id);

  if (sesiTerpilih) {
    existingQuery = existingQuery.eq("kegiatan_sesi_id", sesiTerpilih.id);
  } else {
    existingQuery = existingQuery.is("kegiatan_sesi_id", null);
  }

  const { data: existingPresensi, error: existingError } =
    await existingQuery.maybeSingle();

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
      message: `${mudamudi.nama} sudah melakukan presensi pada sesi ini.`,
      kategori,
      sie,
      kegiatan,
      mudamudi,
    };
  }

  const waktuSekarang = new Date();

  if (sesiTerpilih) {
    if (!isSesiAktifUntukScan(sesiTerpilih, waktuSekarang)) {
      return {
        success: false,
        type: "kegiatan_inactive",
        message: getSesiScanFailureMessage(sesiTerpilih, waktuSekarang),
        kategori,
        sie,
        kegiatan,
        mudamudi,
      };
    }
  } else if (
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
      kategori,
      sie,
      kegiatan,
      mudamudi,
    };
  }

  const status: PresensiStatus =
    presensiMode === "izin"
      ? "izin"
      : determinePresensiStatus(waktuMulaiPresensi, waktuSekarang);

  const waktuCheckin =
    status === "hadir" || status === "terlambat"
      ? waktuSekarang.toISOString()
      : null;

  const { data: presensiData, error: presensiError } = await supabase
    .from("presensi")
    .insert({
      kegiatan_id: kegiatanId,
      kegiatan_sesi_id: sesiTerpilih?.id ?? null,
      mudamudi_id: mudamudi.id,
      waktu_checkin: waktuCheckin,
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
        message: `${mudamudi.nama} sudah melakukan presensi pada sesi ini.`,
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

  const message =
    status === "izin"
      ? `${mudamudi.nama} berhasil dicatat izin.`
      : status === "hadir"
        ? `${mudamudi.nama} berhasil melakukan presensi.`
        : `${mudamudi.nama} berhasil melakukan presensi terlambat.`;

  return {
    success: true,
    type: "success",
    message,
    presensiId: presensiData.id,
    waktuCheckin,
    status,
    metode: "qr",
    kategori,
    sie,
    kegiatan,
    mudamudi,
  };
}
