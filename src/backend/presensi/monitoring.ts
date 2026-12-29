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
const ID_BATCH_SIZE = 500;

const MUDAMUDI_SELECT =
  "id, nama, asal_peserta, desa, kelompok, kelas, jenjang, jenis_kelamin, deleted_at";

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
): Promise<{
  data: MudamudiMonitoring[] | null;
  error: unknown;
}> {
  const allData: MudamudiMonitoring[] = [];

  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("mudamudi")
      .select(MUDAMUDI_SELECT)
      .is("deleted_at", null)
      .order("id", { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) {
      return { data: null, error };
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

async function fetchMudamudiByIds(
  supabase: Awaited<ReturnType<typeof createClient>>,
  ids: number[],
): Promise<{
  data: MudamudiMonitoring[] | null;
  error: unknown;
}> {
  const uniqueIds = [...new Set(ids)].filter(
    (id) => Number.isInteger(id) && id > 0,
  );

  if (uniqueIds.length === 0) {
    return {
      data: [],
      error: null,
    };
  }

  const allData: MudamudiMonitoring[] = [];

  for (let index = 0; index < uniqueIds.length; index += ID_BATCH_SIZE) {
    const batch = uniqueIds.slice(index, index + ID_BATCH_SIZE);

    const { data, error } = await supabase
      .from("mudamudi")
      .select(MUDAMUDI_SELECT)
      .in("id", batch);

    if (error) {
      return {
        data: null,
        error,
      };
    }

    allData.push(...((data ?? []) as MudamudiMonitoring[]));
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

  const targetKegiatan = {
    asal_peserta: kegiatanMonitoring.asal_peserta,
    desa: kegiatanMonitoring.desa,
    kelompok: kegiatanMonitoring.kelompok,
    kelas: kegiatanMonitoring.kelas,
    jenjang: kegiatanMonitoring.jenjang,
    jenis_kelamin: kegiatanMonitoring.jenis_kelamin,
  };

  const isFrozen = kegiatanMonitoring.target_frozen_at !== null;

  const [
    { data: panitiaData, error: panitiaError },
    { data: presensiData, error: presensiError },
    snapshotResult,
  ] = await Promise.all([
    supabase
      .from("kegiatan_panitia")
      .select("mudamudi_id, sie")
      .eq("kegiatan_id", kegiatanId),

    supabase
      .from("presensi")
      .select("id, mudamudi_id, waktu_checkin, status, metode, keterangan")
      .eq("kegiatan_id", kegiatanId)
      .order("waktu_checkin", {
        ascending: true,
        nullsFirst: false,
      }),

    isFrozen
      ? fetchSnapshot(supabase, kegiatanId)
      : Promise.resolve({
          data: [] as MudamudiSnapshot[],
          error: null,
        }),
  ]);

  if (panitiaError) {
    console.error("Gagal mengambil data panitia:", panitiaError);
    return emptyResult("Gagal mengambil data panitia kegiatan.");
  }

  if (presensiError) {
    console.error("Gagal mengambil presensi:", presensiError);
    return emptyResult("Gagal mengambil data presensi.");
  }

  if (snapshotResult.error || !snapshotResult.data) {
    console.error("Gagal mengambil snapshot peserta:", snapshotResult.error);
    return emptyResult("Gagal mengambil data snapshot peserta kegiatan.");
  }

  const panitiaRows = (panitiaData ?? []) as PanitiaMonitoringRow[];
  const snapshotRows = snapshotResult.data;

  const panitiaIds = new Set(panitiaRows.map((item) => item.mudamudi_id));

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

  const requiredMudamudiIds = isFrozen
    ? [
        ...snapshotRows.map((item) => item.mudamudi_id),
        ...presensiMudamudiIds,
        ...panitiaIds,
      ]
    : [...presensiMudamudiIds, ...panitiaIds];

  const [mudamudiByIdsResult, activeMudamudiResult] = await Promise.all([
    fetchMudamudiByIds(supabase, requiredMudamudiIds),
    isFrozen
      ? Promise.resolve({
          data: [] as MudamudiMonitoring[],
          error: null,
        })
      : fetchAllMudamudi(supabase),
  ]);

  if (mudamudiByIdsResult.error || !mudamudiByIdsResult.data) {
    console.error(
      "Gagal mengambil data Muda-Mudi terkait:",
      mudamudiByIdsResult.error,
    );
    return emptyResult("Gagal mengambil data Muda-Mudi.");
  }

  if (activeMudamudiResult.error || !activeMudamudiResult.data) {
    console.error(
      "Gagal mengambil Muda-Mudi aktif:",
      activeMudamudiResult.error,
    );
    return emptyResult("Gagal mengambil data Muda-Mudi.");
  }

  const mudamudiMap = new Map<number, MudamudiMonitoring>();

  for (const item of mudamudiByIdsResult.data) {
    mudamudiMap.set(item.id, item);
  }

  const activeMudamudi = activeMudamudiResult.data;

  for (const item of activeMudamudi) {
    mudamudiMap.set(item.id, item);
  }

  const pesertaSourceMap = new Map<number, MonitoringSource>();

  if (isFrozen) {
    for (const snapshot of snapshotRows) {
      const fallback = mudamudiMap.get(snapshot.mudamudi_id) ?? null;
      const resolved = resolveSnapshot(snapshot, fallback);

      if (!resolved) {
        console.error("[MONITORING] Snapshot tidak dapat dipulihkan:", {
          kegiatanId,
          mudamudiId: snapshot.mudamudi_id,
        });

        continue;
      }

      pesertaSourceMap.set(resolved.id, {
        peserta: resolved,
        snapshot,
      });
    }
  } else {
    for (const item of activeMudamudi) {
      if (!isValidAsalPeserta(item.asal_peserta)) continue;
      if (panitiaIds.has(item.id)) continue;

      if (isMudamudiTargeted(targetKegiatan, item)) {
        pesertaSourceMap.set(item.id, {
          peserta: item,
          snapshot: null,
        });
      }
    }
  }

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

  const panitiaMudamudiMap = new Map<number, MudamudiMonitoring>();

  for (const mudamudiId of panitiaIds) {
    const mudamudi = mudamudiMap.get(mudamudiId);

    if (mudamudi) {
      panitiaMudamudiMap.set(mudamudiId, mudamudi);
    }
  }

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

  const semuaAnggota: MonitoringPeserta[] = [...peserta, ...panitia].sort(
    (a, b) => a.nama.localeCompare(b.nama, "id"),
  );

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
