"use server";

import { requireAdmin } from "../auth/admin";
import { createClient } from "../supabase/server";
import { freezeKegiatanSnapshotIfNeeded } from "./snapshot";
import { isMudamudiTargeted } from "./target";
import type {
  MonitoringPeserta,
  MonitoringPresensi,
  PresensiMetode,
  PresensiStatus,
} from "./types";

type AsalPeserta = "Umum" | "Pondok";

type KegiatanMonitoring = {
  id: number;
  nama: string;
  tanggal_mulai: string;
  tanggal_selesai: string | null;
  jam_mulai: string;
  jam_selesai: string;
  lokasi: string;
  asal_peserta: AsalPeserta[] | null;
  desa: string[] | null;
  kelompok: string[] | null;
  kelas: string[] | null;
  jenjang: string[] | null;
  jenis_kelamin: string | null;
  target_frozen_at: string | null;
};

type MudamudiMonitoring = {
  id: number;
  nama: string;
  asal_peserta: AsalPeserta;
  desa: string;
  kelompok: string;
  kelas: string;
  jenjang: string | null;
  jenis_kelamin: string | null;
};

type MudamudiSnapshot = {
  mudamudi_id: number;
  nama_snapshot: string | null;
  asal_peserta_snapshot: AsalPeserta | null;
  desa_snapshot: string | null;
  kelompok_snapshot: string | null;
  kelas_snapshot: string | null;
  jenjang_snapshot: string | null;
  jenis_kelamin_snapshot: string | null;
};

type PresensiMonitoringRow = {
  id: number;
  mudamudi_id: number;
  waktu_checkin: string | null;
  status: string;
  metode: string;
  keterangan: string | null;
};

function emptyResult(error: string) {
  return {
    data: null as MonitoringPresensi | null,
    error,
  };
}

function canAccessKegiatan(
  kegiatan: KegiatanMonitoring,
  adminDesa: string | null,
  isSuperAdmin: boolean,
) {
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

export async function getMonitoringPresensi(kegiatanId: number) {
  const admin = await requireAdmin();
  const supabase = await createClient();

  if (!Number.isInteger(kegiatanId) || kegiatanId <= 0) {
    return emptyResult("Kegiatan tidak valid.");
  }

  // 1. Ambil data kegiatan beserta seluruh kriteria target peserta.
  const { data: kegiatan, error: kegiatanError } = await supabase
    .from("kegiatan")
    .select(
      "id, nama, tanggal_mulai, tanggal_selesai, jam_mulai, jam_selesai, lokasi, asal_peserta, desa, kelompok, kelas, jenjang, jenis_kelamin, target_frozen_at",
    )
    .eq("id", kegiatanId)
    .maybeSingle();

  if (kegiatanError) {
    console.error("Gagal mengambil kegiatan:", kegiatanError);
    return emptyResult("Gagal mengambil data kegiatan.");
  }

  if (!kegiatan) {
    return emptyResult("Kegiatan tidak ditemukan atau tidak memiliki akses.");
  }

  const kegiatanMonitoring = kegiatan as KegiatanMonitoring;

  if (!canAccessKegiatan(kegiatanMonitoring, admin.desa, admin.isSuperAdmin)) {
    return emptyResult("Kamu tidak memiliki akses ke kegiatan ini.");
  }

  // 2. Bekukan snapshot jika kegiatan sudah berakhir.
  if (
    kegiatanMonitoring.target_frozen_at === null &&
    kegiatanMonitoring.tanggal_selesai
  ) {
    const didFreeze = await freezeKegiatanSnapshotIfNeeded({
      id: kegiatanMonitoring.id,
      tanggal_selesai: kegiatanMonitoring.tanggal_selesai,
      jam_selesai: kegiatanMonitoring.jam_selesai,
      asal_peserta: kegiatanMonitoring.asal_peserta,
      desa: kegiatanMonitoring.desa,
      kelompok: kegiatanMonitoring.kelompok,
      kelas: kegiatanMonitoring.kelas,
      jenjang: kegiatanMonitoring.jenjang,
      jenis_kelamin: kegiatanMonitoring.jenis_kelamin,
      target_frozen_at: kegiatanMonitoring.target_frozen_at,
    });

    if (didFreeze) {
      const { data: refreshed, error: refreshError } = await supabase
        .from("kegiatan")
        .select("target_frozen_at")
        .eq("id", kegiatanId)
        .single();

      if (refreshError) {
        console.error("Gagal memperbarui status snapshot:", refreshError);
      }

      if (refreshed?.target_frozen_at) {
        kegiatanMonitoring.target_frozen_at = refreshed.target_frozen_at;
      }
    }
  }

  let mudamudiSasaran: MudamudiMonitoring[] = [];

  // 3. Jika snapshot sudah dibekukan, gunakan data snapshot.
  if (kegiatanMonitoring.target_frozen_at !== null) {
    const { data: snapshotData, error: snapshotError } = await supabase
      .from("kegiatan_mudamudi")
      .select(
        "mudamudi_id, nama_snapshot, asal_peserta_snapshot, desa_snapshot, kelompok_snapshot, kelas_snapshot, jenjang_snapshot, jenis_kelamin_snapshot",
      )
      .eq("kegiatan_id", kegiatanId)
      .order("nama_snapshot", { ascending: true });

    if (snapshotError) {
      console.error("Gagal mengambil snapshot peserta:", snapshotError);
      return emptyResult("Gagal mengambil data snapshot peserta kegiatan.");
    }

    mudamudiSasaran = ((snapshotData ?? []) as MudamudiSnapshot[]).map(
      (item) => ({
        id: item.mudamudi_id,
        nama: item.nama_snapshot ?? "Nama tidak tersedia",
        asal_peserta: item.asal_peserta_snapshot ?? "Umum",
        desa: item.desa_snapshot ?? "",
        kelompok: item.kelompok_snapshot ?? "",
        kelas: item.kelas_snapshot ?? "",
        jenjang: item.jenjang_snapshot ?? null,
        jenis_kelamin: item.jenis_kelamin_snapshot ?? null,
      }),
    );
  } else {
    // 4. Selama kegiatan belum dibekukan, gunakan data aktif Muda-Mudi.
    let mudamudiQuery = supabase
      .from("mudamudi")
      .select(
        "id, nama, asal_peserta, desa, kelompok, kelas, jenjang, jenis_kelamin",
      )
      .is("deleted_at", null)
      .order("nama", { ascending: true });

    if (kegiatanMonitoring.desa?.length) {
      mudamudiQuery = mudamudiQuery.in("desa", kegiatanMonitoring.desa);
    }

    if (kegiatanMonitoring.kelompok?.length) {
      mudamudiQuery = mudamudiQuery.in("kelompok", kegiatanMonitoring.kelompok);
    }

    if (kegiatanMonitoring.kelas?.length) {
      const kelasList = [...kegiatanMonitoring.kelas];

      if (kelasList.includes("Caberawit")) {
        kelasList.push("Caberawit A", "Caberawit B");
      }

      mudamudiQuery = mudamudiQuery.in("kelas", [...new Set(kelasList)]);
    }

    if (kegiatanMonitoring.jenis_kelamin) {
      mudamudiQuery = mudamudiQuery.eq(
        "jenis_kelamin",
        kegiatanMonitoring.jenis_kelamin,
      );
    }

    const { data: mudamudiData, error: mudamudiError } = await mudamudiQuery;

    if (mudamudiError) {
      console.error("Gagal mengambil Muda-Mudi:", mudamudiError);
      return emptyResult("Gagal mengambil data Muda-Mudi.");
    }

    // Filter seluruh kriteria target secara akurat,
    // termasuk asal_peserta dan jenjang.
    mudamudiSasaran = ((mudamudiData ?? []) as MudamudiMonitoring[]).filter(
      (m) =>
        isMudamudiTargeted(
          {
            asal_peserta: kegiatanMonitoring.asal_peserta,
            desa: kegiatanMonitoring.desa,
            kelompok: kegiatanMonitoring.kelompok,
            kelas: kegiatanMonitoring.kelas,
            jenjang: kegiatanMonitoring.jenjang,
            jenis_kelamin: kegiatanMonitoring.jenis_kelamin,
          },
          m,
        ),
    );

    // 5. Peserta yang sudah presensi tetap ditampilkan,
    // meskipun datanya berubah sehingga tidak lagi memenuhi target.
    const sasaranIds = new Set(mudamudiSasaran.map((m) => m.id));

    const { data: existingPresensiRows, error: existingPresensiError } =
      await supabase
        .from("presensi")
        .select("mudamudi_id")
        .eq("kegiatan_id", kegiatanId);

    if (existingPresensiError) {
      console.error("Gagal mengambil riwayat presensi:", existingPresensiError);
      return emptyResult("Gagal mengambil riwayat presensi peserta.");
    }

    const attendedExtraIds = [
      ...new Set(
        (existingPresensiRows ?? [])
          .map((r) => r.mudamudi_id)
          .filter((id) => !sasaranIds.has(id)),
      ),
    ];

    if (attendedExtraIds.length > 0) {
      const { data: attendedExtraData, error: attendedExtraError } =
        await supabase
          .from("mudamudi")
          .select(
            "id, nama, asal_peserta, desa, kelompok, kelas, jenjang, jenis_kelamin",
          )
          .in("id", attendedExtraIds);

      if (attendedExtraError) {
        console.error("Gagal mengambil peserta tambahan:", attendedExtraError);
        return emptyResult("Gagal mengambil data peserta yang sudah presensi.");
      }

      if (attendedExtraData?.length) {
        mudamudiSasaran = [
          ...mudamudiSasaran,
          ...(attendedExtraData as MudamudiMonitoring[]),
        ];
      }
    }
  }

  // 6. Ambil seluruh data presensi kegiatan.
  const { data: presensiData, error: presensiError } = await supabase
    .from("presensi")
    .select("id, mudamudi_id, waktu_checkin, status, metode, keterangan")
    .eq("kegiatan_id", kegiatanId)
    .order("waktu_checkin", {
      ascending: true,
      nullsFirst: false,
    });

  if (presensiError) {
    console.error("Gagal mengambil presensi:", presensiError);
    return emptyResult("Gagal mengambil data presensi.");
  }

  // 7. Buat pemetaan presensi berdasarkan ID Muda-Mudi.
  const presensiMap = new Map<
    number,
    {
      presensi_id: number;
      waktu_checkin: string | null;
      status: PresensiStatus;
      metode: PresensiMetode;
      keterangan: string | null;
    }
  >();

  for (const item of (presensiData ?? []) as PresensiMonitoringRow[]) {
    presensiMap.set(item.mudamudi_id, {
      presensi_id: item.id,
      waktu_checkin: item.waktu_checkin,
      status: item.status as PresensiStatus,
      metode: item.metode as PresensiMetode,
      keterangan: item.keterangan,
    });
  }

  // 8. Gabungkan data peserta dan data presensi.
  const peserta: MonitoringPeserta[] = mudamudiSasaran.map((item) => {
    const presensi = presensiMap.get(item.id);

    return {
      presensi_id: presensi?.presensi_id ?? null,
      mudamudi_id: item.id,
      nama: item.nama,
      asal_peserta: item.asal_peserta,
      desa: item.desa,
      kelompok: item.kelompok,
      kelas: item.kelas,
      jenjang: item.jenjang ?? null,
      jenis_kelamin: item.jenis_kelamin ?? null,
      waktu_checkin: presensi?.waktu_checkin ?? null,
      status: presensi?.status ?? null,
      metode: presensi?.metode ?? null,
      keterangan: presensi?.keterangan ?? null,
    };
  });

  // 9. Hitung statistik presensi.
  let totalHadir = 0;
  let totalTerlambat = 0;
  let totalIzin = 0;
  let totalSakit = 0;
  let totalAlpa = 0;
  let totalBelumHadir = 0;

  for (const item of peserta) {
    switch (item.status) {
      case "hadir":
        totalHadir++;
        break;
      case "terlambat":
        totalTerlambat++;
        break;
      case "izin":
        totalIzin++;
        break;
      case "sakit":
        totalSakit++;
        break;
      case "alpa":
        totalAlpa++;
        break;
      default:
        totalBelumHadir++;
        break;
    }
  }

  return {
    data: {
      kegiatan: kegiatanMonitoring,
      totalPeserta: peserta.length,
      totalHadir,
      totalTerlambat,
      totalIzin,
      totalSakit,
      totalAlpa,
      totalBelumHadir,
      peserta,
    } satisfies MonitoringPresensi,
  };
}
