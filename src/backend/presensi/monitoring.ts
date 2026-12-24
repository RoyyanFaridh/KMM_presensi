"use server";

import { requireAdmin } from "../auth/admin";
import { createClient } from "../supabase/server";
import { freezeKegiatanSnapshotIfNeeded } from "./snapshot";
import { getTargetMismatchReasons, isMudamudiTargeted } from "./target";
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
  desa: string | null;
  kelompok: string | null;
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

type PanitiaMonitoringRow = {
  mudamudi_id: number;
  sie: string;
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

function isValidAsalPeserta(value: string | null): value is AsalPeserta {
  return value === "Umum" || value === "Pondok";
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

  // 2. Bekukan snapshot hanya jika kegiatan sudah benar-benar berakhir.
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

  // 3. Siapkan kriteria target kegiatan.
  const targetKegiatan = {
    asal_peserta: kegiatanMonitoring.asal_peserta,
    desa: kegiatanMonitoring.desa,
    kelompok: kegiatanMonitoring.kelompok,
    kelas: kegiatanMonitoring.kelas,
    jenjang: kegiatanMonitoring.jenjang,
    jenis_kelamin: kegiatanMonitoring.jenis_kelamin,
  };

  let mudamudiSasaran: MudamudiMonitoring[] = [];

  // 4. Ambil data panitia kegiatan.
  // Panitia tidak harus memenuhi kriteria target peserta.
  const { data: panitiaData, error: panitiaError } = await supabase
    .from("kegiatan_panitia")
    .select("mudamudi_id, sie")
    .eq("kegiatan_id", kegiatanId);

  if (panitiaError) {
    console.error("Gagal mengambil data panitia:", panitiaError);
    return emptyResult("Gagal mengambil data panitia kegiatan.");
  }

  const panitiaRows = (panitiaData ?? []) as PanitiaMonitoringRow[];
  const panitiaIds = new Set(panitiaRows.map((item) => item.mudamudi_id));

  // 5. Jika snapshot sudah dibekukan, gunakan data snapshot peserta.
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

    mudamudiSasaran = [];

    for (const item of (snapshotData ?? []) as MudamudiSnapshot[]) {
      // Pengaman agar panitia tidak muncul sebagai peserta.
      if (panitiaIds.has(item.mudamudi_id)) continue;

      if (!isValidAsalPeserta(item.asal_peserta_snapshot)) {
        console.error("Asal peserta pada snapshot tidak valid:", {
          kegiatanId,
          mudamudiId: item.mudamudi_id,
          asalPeserta: item.asal_peserta_snapshot,
        });

        continue;
      }

      mudamudiSasaran.push({
        id: item.mudamudi_id,
        nama: item.nama_snapshot ?? "Nama tidak tersedia",
        asal_peserta: item.asal_peserta_snapshot,
        desa: item.desa_snapshot,
        kelompok: item.kelompok_snapshot,
        kelas: item.kelas_snapshot ?? "",
        jenjang: item.jenjang_snapshot,
        jenis_kelamin: item.jenis_kelamin_snapshot,
      });
    }

    console.info("[MONITORING] Menggunakan snapshot:", {
      kegiatanId,
      targetFrozenAt: kegiatanMonitoring.target_frozen_at,
      totalSnapshot: snapshotData?.length ?? 0,
      totalPondokSnapshot:
        snapshotData?.filter((item) => item.asal_peserta_snapshot === "Pondok")
          .length ?? 0,
      totalPondokValid: mudamudiSasaran.filter(
        (item) => item.asal_peserta === "Pondok",
      ).length,
    });
  } else {
    // 6. Selama kegiatan belum dibekukan, gunakan data aktif Muda-Mudi.
    const { data: mudamudiData, error: mudamudiError } = await supabase
      .from("mudamudi")
      .select(
        "id, nama, asal_peserta, desa, kelompok, kelas, jenjang, jenis_kelamin",
      )
      .is("deleted_at", null)
      .order("nama", { ascending: true });

    if (mudamudiError) {
      console.error("Gagal mengambil Muda-Mudi:", mudamudiError);
      return emptyResult("Gagal mengambil data Muda-Mudi.");
    }

    const allMudamudi = (mudamudiData ?? []) as MudamudiMonitoring[];

    // 7. DIAGNOSTIK: periksa seluruh peserta Pondok dan alasan kegagalannya.
    const pondokData = allMudamudi.filter((m) => m.asal_peserta === "Pondok");

    const pondokDebug = pondokData.map((m) => ({
      id: m.id,
      nama: m.nama,
      asal_peserta: m.asal_peserta,
      desa: m.desa,
      kelompok: m.kelompok,
      kelas: m.kelas,
      jenjang: m.jenjang,
      jenis_kelamin: m.jenis_kelamin,
      cocok: isValidAsalPeserta(m.asal_peserta)
        ? isMudamudiTargeted(targetKegiatan, m)
        : false,
      alasanTidakCocok: isValidAsalPeserta(m.asal_peserta)
        ? getTargetMismatchReasons(targetKegiatan, m)
        : ["asal_peserta tidak valid"],
    }));

    console.group(`[MONITORING DEBUG] Kegiatan ${kegiatanId}`);

    console.log("Status snapshot:", {
      targetFrozenAt: kegiatanMonitoring.target_frozen_at,
      sumberData: "Muda-Mudi aktif",
    });

    console.log("Target kegiatan:", targetKegiatan);

    console.log("Ringkasan data:", {
      totalMudaMudi: allMudamudi.length,
      totalPondok: pondokData.length,
      totalPondokLolosTarget: pondokDebug.filter((m) => m.cocok).length,
      totalPondokTidakLolosTarget: pondokDebug.filter((m) => !m.cocok).length,
    });

    console.table(pondokDebug);
    console.groupEnd();

    // 8. Validasi seluruh kriteria target.
    mudamudiSasaran = allMudamudi.filter((m) => {
      if (panitiaIds.has(m.id)) return false;

      if (!isValidAsalPeserta(m.asal_peserta)) {
        return false;
      }

      return isMudamudiTargeted(targetKegiatan, m);
    });

    // 9. Peserta yang sudah presensi tetap ditampilkan,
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
          .filter((id) => !sasaranIds.has(id) && !panitiaIds.has(id)),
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
        const extraParticipants = (
          attendedExtraData as MudamudiMonitoring[]
        ).filter((m) => isValidAsalPeserta(m.asal_peserta));

        mudamudiSasaran = [...mudamudiSasaran, ...extraParticipants];
      }
    }
  }

  // 10. Ambil detail Muda-Mudi panitia.
  // Data panitia tetap ditampilkan meskipun tidak memenuhi target peserta.
  const panitiaMudamudiIds = [...panitiaIds];

  let panitiaMudamudi: MudamudiMonitoring[] = [];

  if (panitiaMudamudiIds.length > 0) {
    const { data: panitiaMembers, error: panitiaMembersError } = await supabase
      .from("mudamudi")
      .select(
        "id, nama, asal_peserta, desa, kelompok, kelas, jenjang, jenis_kelamin",
      )
      .in("id", panitiaMudamudiIds);

    if (panitiaMembersError) {
      console.error(
        "Gagal mengambil detail Muda-Mudi panitia:",
        panitiaMembersError,
      );
      return emptyResult("Gagal mengambil detail Muda-Mudi panitia.");
    }

    panitiaMudamudi = (panitiaMembers ?? []) as MudamudiMonitoring[];
  }

  // 11. Ambil seluruh data presensi kegiatan.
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

  // 12. Buat pemetaan presensi berdasarkan ID Muda-Mudi.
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

  // 13. Gabungkan data peserta dan data presensi.
  const peserta: MonitoringPeserta[] = mudamudiSasaran.map((item) => {
    const presensi = presensiMap.get(item.id);

    return {
      presensi_id: presensi?.presensi_id ?? null,
      mudamudi_id: item.id,
      nama: item.nama,
      kategori: "peserta",
      sie: null,
      asal_peserta: item.asal_peserta,
      desa: item.desa ?? "",
      kelompok: item.kelompok ?? "",
      kelas: item.kelas,
      jenjang: item.jenjang ?? null,
      jenis_kelamin: item.jenis_kelamin ?? null,
      waktu_checkin: presensi?.waktu_checkin ?? null,
      status: presensi?.status ?? null,
      metode: presensi?.metode ?? null,
      keterangan: presensi?.keterangan ?? null,
    };
  });

  // 14. Mapping panitia ke format MonitoringPeserta.
  const panitia: MonitoringPeserta[] = panitiaRows.flatMap((item) => {
    const mudamudi = panitiaMudamudi.find(
      (member) => member.id === item.mudamudi_id,
    );

    if (!mudamudi || !isValidAsalPeserta(mudamudi.asal_peserta)) {
      return [];
    }

    const presensi = presensiMap.get(mudamudi.id);

    return [
      {
        presensi_id: presensi?.presensi_id ?? null,
        mudamudi_id: mudamudi.id,
        nama: mudamudi.nama,
        kategori: "panitia",
        sie: item.sie,
        asal_peserta: mudamudi.asal_peserta,
        desa: mudamudi.desa ?? "",
        kelompok: mudamudi.kelompok ?? "",
        kelas: mudamudi.kelas,
        jenjang: mudamudi.jenjang ?? null,
        jenis_kelamin: mudamudi.jenis_kelamin ?? null,
        waktu_checkin: presensi?.waktu_checkin ?? null,
        status: presensi?.status ?? null,
        metode: presensi?.metode ?? null,
        keterangan: presensi?.keterangan ?? null,
      },
    ];
  });

  // 15. Gabungkan seluruh anggota kegiatan.
  // Panitia dan peserta berada dalam satu daftar, tanpa duplikasi.
  const semuaAnggota: MonitoringPeserta[] = [...peserta, ...panitia].sort(
    (a, b) => a.nama.localeCompare(b.nama, "id"),
  );

  // 16. Hitung statistik dari seluruh anggota kegiatan.
  let totalHadir = 0;
  let totalTerlambat = 0;
  let totalIzin = 0;
  let totalSakit = 0;
  let totalAlpa = 0;
  let totalBelumHadir = 0;

  for (const item of semuaAnggota) {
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
      totalPeserta: semuaAnggota.length,
      totalHadir,
      totalTerlambat,
      totalIzin,
      totalSakit,
      totalAlpa,
      totalBelumHadir,
      peserta: semuaAnggota,
    } satisfies MonitoringPresensi,
  };
}
