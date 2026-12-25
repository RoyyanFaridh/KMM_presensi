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
  deleted_at?: string | null;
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

type MonitoringSource = {
  peserta: MudamudiMonitoring;
  snapshot: MudamudiSnapshot | null;
};

const PAGE_SIZE = 1000;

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

function isValidAsalPeserta(
  value: string | null | undefined,
): value is AsalPeserta {
  return value === "Umum" || value === "Pondok";
}

function isValidStatus(value: string): value is PresensiStatus {
  return (
    value === "hadir" ||
    value === "terlambat" ||
    value === "izin" ||
    value === "sakit" ||
    value === "alpa"
  );
}

function isValidMetode(value: string): value is PresensiMetode {
  return value === "qr" || value === "manual";
}

function resolveSnapshot(
  snapshot: MudamudiSnapshot,
  mudamudi: MudamudiMonitoring | null,
): MudamudiMonitoring | null {
  const asalPeserta =
    snapshot.asal_peserta_snapshot ?? mudamudi?.asal_peserta ?? null;

  if (!isValidAsalPeserta(asalPeserta)) {
    return null;
  }

  // Data snapshot menjadi sumber utama untuk histori.
  // Data mudamudi digunakan sebagai fallback untuk snapshot lama
  // yang kolom atributnya masih NULL.
  return {
    id: snapshot.mudamudi_id,

    nama: snapshot.nama_snapshot ?? mudamudi?.nama ?? "Nama tidak tersedia",

    asal_peserta: asalPeserta,

    desa: snapshot.desa_snapshot ?? mudamudi?.desa ?? null,

    kelompok: snapshot.kelompok_snapshot ?? mudamudi?.kelompok ?? null,

    kelas: snapshot.kelas_snapshot ?? mudamudi?.kelas ?? "",

    jenjang: snapshot.jenjang_snapshot ?? mudamudi?.jenjang ?? null,

    jenis_kelamin:
      snapshot.jenis_kelamin_snapshot ?? mudamudi?.jenis_kelamin ?? null,

    deleted_at: mudamudi?.deleted_at ?? null,
  };
}

async function fetchAllMudamudi(
  supabase: Awaited<ReturnType<typeof createClient>>,
  includeDeleted = false,
): Promise<{
  data: MudamudiMonitoring[] | null;
  error: unknown;
}> {
  const allData: MudamudiMonitoring[] = [];

  for (let offset = 0; ; offset += PAGE_SIZE) {
    let query = supabase
      .from("mudamudi")
      .select(
        "id, nama, asal_peserta, desa, kelompok, kelas, jenjang, jenis_kelamin, deleted_at",
      )
      .order("id", { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1);

    if (!includeDeleted) {
      query = query.is("deleted_at", null);
    }

    const { data, error } = await query;

    if (error) {
      return {
        data: null,
        error,
      };
    }

    const rows = (data ?? []) as MudamudiMonitoring[];
    allData.push(...rows);

    if (rows.length < PAGE_SIZE) break;
  }

  return {
    data: allData,
    error: null,
  };
}

async function fetchSnapshot(
  supabase: Awaited<ReturnType<typeof createClient>>,
  kegiatanId: number,
): Promise<{
  data: MudamudiSnapshot[] | null;
  error: unknown;
}> {
  const allData: MudamudiSnapshot[] = [];

  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("kegiatan_mudamudi")
      .select(
        "mudamudi_id, nama_snapshot, asal_peserta_snapshot, desa_snapshot, kelompok_snapshot, kelas_snapshot, jenjang_snapshot, jenis_kelamin_snapshot",
      )
      .eq("kegiatan_id", kegiatanId)
      .order("mudamudi_id", { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) {
      return {
        data: null,
        error,
      };
    }

    const rows = (data ?? []) as MudamudiSnapshot[];
    allData.push(...rows);

    if (rows.length < PAGE_SIZE) break;
  }

  return {
    data: allData,
    error: null,
  };
}

export async function getMonitoringPresensi(kegiatanId: number) {
  const admin = await requireAdmin();
  const supabase = await createClient();

  if (!Number.isInteger(kegiatanId) || kegiatanId <= 0) {
    return emptyResult("Kegiatan tidak valid.");
  }

  // 1. Ambil kegiatan beserta seluruh kriteria target.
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
        .maybeSingle();

      if (refreshError) {
        console.error("Gagal memperbarui status snapshot:", refreshError);
      }

      if (refreshed?.target_frozen_at) {
        kegiatanMonitoring.target_frozen_at = refreshed.target_frozen_at;
      }
    }
  }

  // 3. Siapkan konfigurasi target.
  const targetKegiatan = {
    asal_peserta: kegiatanMonitoring.asal_peserta,
    desa: kegiatanMonitoring.desa,
    kelompok: kegiatanMonitoring.kelompok,
    kelas: kegiatanMonitoring.kelas,
    jenjang: kegiatanMonitoring.jenjang,
    jenis_kelamin: kegiatanMonitoring.jenis_kelamin,
  };

  // 4. Ambil data panitia.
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

  // 5. Ambil data presensi terlebih dahulu.
  // Digunakan untuk mempertahankan peserta yang sudah presensi.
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

  const presensiRows = (presensiData ?? []) as PresensiMonitoringRow[];

  const presensiMap = new Map<
    number,
    {
      presensi_id: number;
      waktu_checkin: string | null;
      status: PresensiStatus | null;
      metode: PresensiMetode | null;
      keterangan: string | null;
    }
  >();

  for (const item of presensiRows) {
    const status = isValidStatus(item.status) ? item.status : null;

    const metode = isValidMetode(item.metode) ? item.metode : null;

    presensiMap.set(item.mudamudi_id, {
      presensi_id: item.id,
      waktu_checkin: item.waktu_checkin,
      status,
      metode,
      keterangan: item.keterangan,
    });
  }

  const presensiMudamudiIds = new Set(
    presensiRows.map((item) => item.mudamudi_id),
  );

  // 6. Ambil seluruh data Muda-Mudi.
  // Data yang dihapus juga diperlukan untuk fallback snapshot
  // atau peserta yang sudah memiliki presensi.
  const { data: allMudamudiData, error: mudamudiError } =
    await fetchAllMudamudi(supabase, true);

  if (mudamudiError || !allMudamudiData) {
    console.error("Gagal mengambil Muda-Mudi:", mudamudiError);

    return emptyResult("Gagal mengambil data Muda-Mudi.");
  }

  const mudamudiMap = new Map<number, MudamudiMonitoring>();

  for (const item of allMudamudiData) {
    mudamudiMap.set(item.id, item);
  }

  // 7. Ambil snapshot jika kegiatan sudah dibekukan.
  let snapshotRows: MudamudiSnapshot[] = [];

  if (kegiatanMonitoring.target_frozen_at !== null) {
    const { data: snapshotData, error: snapshotError } = await fetchSnapshot(
      supabase,
      kegiatanId,
    );

    if (snapshotError || !snapshotData) {
      console.error("Gagal mengambil snapshot peserta:", snapshotError);

      return emptyResult("Gagal mengambil data snapshot peserta kegiatan.");
    }

    snapshotRows = snapshotData;
  }

  // 8. Siapkan sumber data peserta.
  const pesertaSourceMap = new Map<number, MonitoringSource>();

  if (kegiatanMonitoring.target_frozen_at !== null) {
    // Snapshot menjadi sumber utama histori.
    // Jika atribut snapshot NULL, gunakan data mudamudi.
    for (const snapshot of snapshotRows) {
      const fallback = mudamudiMap.get(snapshot.mudamudi_id) ?? null;

      const resolved = resolveSnapshot(snapshot, fallback);

      if (!resolved) {
        console.error("[MONITORING] Snapshot tidak dapat dipulihkan:", {
          kegiatanId,
          mudamudiId: snapshot.mudamudi_id,
          snapshot,
        });

        continue;
      }

      pesertaSourceMap.set(resolved.id, {
        peserta: resolved,
        snapshot,
      });
    }

    console.info("[MONITORING] Menggunakan snapshot:", {
      kegiatanId,
      targetFrozenAt: kegiatanMonitoring.target_frozen_at,
      totalSnapshot: snapshotRows.length,
      totalPondokSnapshot: snapshotRows.filter(
        (item) => item.asal_peserta_snapshot === "Pondok",
      ).length,
      totalSnapshotNull: snapshotRows.filter(
        (item) => !isValidAsalPeserta(item.asal_peserta_snapshot),
      ).length,
      totalPondokValid: [...pesertaSourceMap.values()].filter(
        (item) => item.peserta.asal_peserta === "Pondok",
      ).length,
    });
  } else {
    // Kegiatan belum frozen: gunakan data Muda-Mudi aktif.
    const activeMudamudi = allMudamudiData.filter(
      (item) =>
        item.deleted_at == null && isValidAsalPeserta(item.asal_peserta),
    );

    // 9. Validasi seluruh peserta berdasarkan target.
    const pondokData = activeMudamudi.filter(
      (item) => item.asal_peserta === "Pondok",
    );

    const pondokDebug = pondokData.map((item) => ({
      id: item.id,
      nama: item.nama,
      asal_peserta: item.asal_peserta,
      desa: item.desa,
      kelompok: item.kelompok,
      kelas: item.kelas,
      jenjang: item.jenjang,
      jenis_kelamin: item.jenis_kelamin,
      cocok: isMudamudiTargeted(targetKegiatan, item),
      alasanTidakCocok: getTargetMismatchReasons(targetKegiatan, item),
    }));

    console.group(`[MONITORING DEBUG] Kegiatan ${kegiatanId}`);

    console.log("Status snapshot:", {
      targetFrozenAt: kegiatanMonitoring.target_frozen_at,
      sumberData: "Muda-Mudi aktif",
    });

    console.log("Target kegiatan:", targetKegiatan);

    console.log("Ringkasan data:", {
      totalMudaMudi: activeMudamudi.length,
      totalPondok: pondokData.length,
      totalPondokLolosTarget: pondokDebug.filter((item) => item.cocok).length,
      totalPondokTidakLolosTarget: pondokDebug.filter((item) => !item.cocok)
        .length,
    });

    console.table(pondokDebug);
    console.groupEnd();

    for (const item of activeMudamudi) {
      if (panitiaIds.has(item.id)) continue;

      if (isMudamudiTargeted(targetKegiatan, item)) {
        pesertaSourceMap.set(item.id, {
          peserta: item,
          snapshot: null,
        });
      }
    }
  }

  // 10. Tambahkan peserta yang sudah presensi.
  // Mereka tetap ditampilkan meskipun tidak lagi sesuai target
  // atau sudah dihapus dari data aktif.
  for (const mudamudiId of presensiMudamudiIds) {
    if (panitiaIds.has(mudamudiId)) continue;

    if (pesertaSourceMap.has(mudamudiId)) continue;

    const mudamudi = mudamudiMap.get(mudamudiId);

    if (!mudamudi) {
      console.error("[MONITORING] Peserta presensi tidak ditemukan:", {
        kegiatanId,
        mudamudiId,
      });

      continue;
    }

    if (!isValidAsalPeserta(mudamudi.asal_peserta)) {
      continue;
    }

    pesertaSourceMap.set(mudamudiId, {
      peserta: mudamudi,
      snapshot: null,
    });
  }

  // 11. Ambil detail panitia.
  // Panitia tetap ditampilkan meskipun bukan target peserta.
  const panitiaMudamudiIds = [...panitiaIds];

  let panitiaMudamudi: MudamudiMonitoring[] = [];

  if (panitiaMudamudiIds.length > 0) {
    const { data: panitiaMembers, error: panitiaMembersError } = await supabase
      .from("mudamudi")
      .select(
        "id, nama, asal_peserta, desa, kelompok, kelas, jenjang, jenis_kelamin, deleted_at",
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

  const panitiaMudamudiMap = new Map(
    panitiaMudamudi.map((item) => [item.id, item]),
  );

  // 12. Mapping peserta.
  const peserta: MonitoringPeserta[] = [...pesertaSourceMap.values()].map(
    ({ peserta: item }) => {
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
    },
  );

  // 13. Mapping panitia.
  const panitia: MonitoringPeserta[] = panitiaRows.flatMap((item) => {
    const mudamudi = panitiaMudamudiMap.get(item.mudamudi_id);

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

  // 14. Gabungkan peserta dan panitia.
  // Panitia sudah dikeluarkan dari peserta sehingga tidak duplikat.
  const semuaAnggota: MonitoringPeserta[] = [...peserta, ...panitia].sort(
    (a, b) => a.nama.localeCompare(b.nama, "id"),
  );

  // 15. Hitung statistik.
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

  // 16. Return mempertahankan kontrak MonitoringPresensi.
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
