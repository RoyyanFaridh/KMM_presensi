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

type KegiatanSesiMonitoring = {
  id: number;
  kegiatan_id: number;
  nama_sesi: string;
  urutan: number;
  mulai_at: string;
  selesai_at: string;
  created_at?: string;
  updated_at?: string;
};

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
  sesi?: KegiatanSesiMonitoring[];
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
  kegiatan_sesi_id: number | null;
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

type ResolvedPresensi = {
  presensi_id: number | null;
  kegiatan_sesi_id: number | null;
  waktu_checkin: string | null;
  status: PresensiStatus | null;
  metode: PresensiMetode | null;
  keterangan: string | null;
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
  return value === "qr" || value === "manual" || value === "otomatis";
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

function normalizeInheritedStatus(status: PresensiStatus): PresensiStatus {
  return status === "terlambat" ? "hadir" : status;
}

function resolvePresensiUntukSesi(
  presensiRows: PresensiMonitoringRow[],
  sesi: KegiatanSesiMonitoring[],
  selectedSesiId: number,
): Map<number, ResolvedPresensi> {
  const result = new Map<number, ResolvedPresensi>();

  const selectedIndex = sesi.findIndex((item) => item.id === selectedSesiId);

  if (selectedIndex < 0) {
    return result;
  }

  const sesiTerpilih = sesi.slice(0, selectedIndex + 1);
  const sesiIds = new Set(sesiTerpilih.map((item) => item.id));

  const presensiByMudamudi = new Map<
    number,
    Map<number, PresensiMonitoringRow>
  >();

  for (const row of presensiRows) {
    if (row.kegiatan_sesi_id === null || !sesiIds.has(row.kegiatan_sesi_id)) {
      continue;
    }

    const rowsBySesi =
      presensiByMudamudi.get(row.mudamudi_id) ??
      new Map<number, PresensiMonitoringRow>();

    rowsBySesi.set(row.kegiatan_sesi_id, row);
    presensiByMudamudi.set(row.mudamudi_id, rowsBySesi);
  }

  for (const [mudamudiId, rowsBySesi] of presensiByMudamudi) {
    let statusSebelumnya: PresensiStatus | null = null;
    let presensiTerpilih: ResolvedPresensi | null = null;

    for (const itemSesi of sesiTerpilih) {
      const row = rowsBySesi.get(itemSesi.id);

      if (row) {
        const status = isValidStatus(row.status) ? row.status : null;
        const metode = isValidMetode(row.metode) ? row.metode : null;

        presensiTerpilih = {
          presensi_id: row.id,
          kegiatan_sesi_id: row.kegiatan_sesi_id,
          waktu_checkin: row.waktu_checkin,
          status,
          metode,
          keterangan: row.keterangan,
        };

        statusSebelumnya = status;
        continue;
      }

      if (statusSebelumnya !== null) {
        const inheritedStatus = normalizeInheritedStatus(statusSebelumnya);

        presensiTerpilih = {
          presensi_id: null,
          kegiatan_sesi_id: null,
          waktu_checkin: null,
          status: inheritedStatus,
          metode: "otomatis",
          keterangan: null,
        };

        statusSebelumnya = inheritedStatus;
      } else {
        presensiTerpilih = null;
      }
    }

    if (presensiTerpilih) {
      result.set(mudamudiId, presensiTerpilih);
    }
  }

  return result;
}

export async function getMonitoringPresensi(
  kegiatanId: number,
  kegiatanSesiId?: number | null,
) {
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
    { data: sesiData, error: sesiError },
    { data: panitiaData, error: panitiaError },
    { data: presensiData, error: presensiError },
    snapshotResult,
  ] = await Promise.all([
    supabase
      .from("kegiatan_sesi")
      .select(
        "id, kegiatan_id, nama_sesi, urutan, mulai_at, selesai_at, created_at, updated_at",
      )
      .eq("kegiatan_id", kegiatanId)
      .order("urutan", { ascending: true }),

    supabase
      .from("kegiatan_panitia")
      .select("mudamudi_id, sie")
      .eq("kegiatan_id", kegiatanId),

    supabase
      .from("presensi")
      .select(
        "id, mudamudi_id, kegiatan_sesi_id, waktu_checkin, status, metode, keterangan",
      )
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

  if (sesiError) {
    console.error("Gagal mengambil sesi kegiatan:", sesiError);
    return emptyResult("Gagal mengambil data sesi kegiatan.");
  }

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

  const sesi = (sesiData ?? []) as KegiatanSesiMonitoring[];

  kegiatanMonitoring.sesi = sesi;

  let selectedSesi: KegiatanSesiMonitoring | null = null;

  if (sesi.length > 0) {
    if (kegiatanSesiId !== undefined && kegiatanSesiId !== null) {
      selectedSesi = sesi.find((item) => item.id === kegiatanSesiId) ?? null;

      if (!selectedSesi) {
        return emptyResult("Sesi presensi tidak ditemukan pada kegiatan ini.");
      }
    } else {
      selectedSesi = sesi[0];
    }
  } else if (kegiatanSesiId !== undefined && kegiatanSesiId !== null) {
    return emptyResult("Kegiatan ini belum memiliki sesi presensi.");
  }

  const selectedSesiId = selectedSesi?.id ?? null;

  const panitiaRows = (panitiaData ?? []) as PanitiaMonitoringRow[];
  const snapshotRows = snapshotResult.data;
  const presensiRows = (presensiData ?? []) as PresensiMonitoringRow[];

  const panitiaIds = new Set(panitiaRows.map((item) => item.mudamudi_id));

  const presensiMap = new Map<number, ResolvedPresensi>();

  let relevantPresensiRows: PresensiMonitoringRow[] = [];

  if (selectedSesiId !== null) {
    const selectedIndex = sesi.findIndex((item) => item.id === selectedSesiId);

    const relevantSesiIds = new Set(
      sesi.slice(0, selectedIndex + 1).map((item) => item.id),
    );

    relevantPresensiRows = presensiRows.filter(
      (item) =>
        item.kegiatan_sesi_id !== null &&
        relevantSesiIds.has(item.kegiatan_sesi_id),
    );

    const resolved = resolvePresensiUntukSesi(
      relevantPresensiRows,
      sesi,
      selectedSesiId,
    );

    for (const [mudamudiId, presensi] of resolved) {
      presensiMap.set(mudamudiId, presensi);
    }
  } else {
    relevantPresensiRows = presensiRows.filter(
      (item) => item.kegiatan_sesi_id === null,
    );

    for (const item of relevantPresensiRows) {
      presensiMap.set(item.mudamudi_id, {
        presensi_id: item.id,
        kegiatan_sesi_id: null,
        waktu_checkin: item.waktu_checkin,
        status: isValidStatus(item.status) ? item.status : null,
        metode: isValidMetode(item.metode) ? item.metode : null,
        keterangan: item.keterangan,
      });
    }
  }

  const presensiMudamudiIds = new Set(
    relevantPresensiRows.map((item) => item.mudamudi_id),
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
      if (panitiaIds.has(snapshot.mudamudi_id)) {
        continue;
      }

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
        kegiatan_sesi_id: presensi?.kegiatan_sesi_id ?? null,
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
        kegiatan_sesi_id: presensi?.kegiatan_sesi_id ?? null,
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
      kegiatanSesiId: selectedSesiId,
      kegiatanSesi: selectedSesi,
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
