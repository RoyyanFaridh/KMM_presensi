"use server";

import { requireAdmin } from "../auth/admin";
import { createClient } from "../supabase/server";
import { isMudamudiTargeted } from "./target";
import { freezeKegiatanSnapshotIfNeeded } from "./snapshot";

import type {
  PresensiMetode,
  RekapitulasiKegiatan,
  RekapitulasiPresensi,
  RekapitulasiStatus,
} from "./types";

type AsalPeserta = "Umum" | "Pondok";
type FilterValue = string | string[];

type GetRekapitulasiParams = {
  page: number;
  itemsPerPage: number;
  search?: string;
  bulan?: string;
  kegiatanId?: number;
  desa?: FilterValue;
  kelompok?: FilterValue;
  kelas?: FilterValue;
};

type KegiatanRekap = {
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

type MudamudiRekap = {
  id: number;
  nama: string;
  asal_peserta: AsalPeserta;
  desa: string | null;
  kelompok: string | null;
  kelas: string;
  jenjang: string | null;
  jenis_kelamin: string | null;
  deleted_at: string | null;
};

type SnapshotRekap = {
  kegiatan_id: number;
  mudamudi_id: number;
  nama_snapshot: string | null;
  asal_peserta_snapshot: AsalPeserta | null;
  desa_snapshot: string | null;
  kelompok_snapshot: string | null;
  kelas_snapshot: string | null;
  jenjang_snapshot: string | null;
  jenis_kelamin_snapshot: string | null;
};

type PresensiRekap = {
  kegiatan_id: number;
  mudamudi_id: number;
  status: string;
  metode: string | null;
  waktu_checkin: string | null;
  keterangan: string | null;
};

const PAGE_SIZE = 1000;
const IN_BATCH_SIZE = 100;

function normalizeFilter(value?: FilterValue): string[] {
  if (Array.isArray(value)) {
    return Array.from(
      new Set(value.map((item) => item.trim()).filter(Boolean)),
    );
  }

  if (typeof value === "string" && value.trim()) {
    return [value.trim()];
  }

  return [];
}

function isValidAsalPeserta(
  value: string | null | undefined,
): value is AsalPeserta {
  return value === "Umum" || value === "Pondok";
}

function emptyResult(
  page: number,
  itemsPerPage: number,
  error: string,
  totalItems = 0,
  totalPages = 0,
) {
  return {
    data: {
      mudamudi: [],
      kegiatan: [],
      kehadiran: [],
    } as RekapitulasiPresensi,
    pagination: {
      page,
      itemsPerPage,
      totalItems,
      totalPages,
    },
    error,
  };
}

function canAccessKegiatan(
  kegiatan: KegiatanRekap,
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

function mapKegiatan(item: KegiatanRekap): RekapitulasiKegiatan {
  return {
    id: item.id,
    nama: item.nama,
    tanggal_mulai: item.tanggal_mulai,
    tanggal_selesai: item.tanggal_selesai ?? item.tanggal_mulai,
    jam_mulai: item.jam_mulai,
    jam_selesai: item.jam_selesai,
    lokasi: item.lokasi,
    asal_peserta: item.asal_peserta,
    desa: item.desa,
    kelompok: item.kelompok,
    kelas: item.kelas,
    jenjang: item.jenjang,
    jenis_kelamin: item.jenis_kelamin,
  };
}

/**
 * Filter desa dan kelompok hanya relevan untuk peserta Umum.
 * Pondok tidak memiliki desa maupun kelompok.
 *
 * Jika filter desa/kelompok digunakan, data Pondok tidak
 * dimasukkan karena tidak dapat memenuhi filter tersebut.
 */
function matchesFilters(
  mudamudi: MudamudiRekap,
  desaFilters: string[],
  kelompokFilters: string[],
  kelasFilters: string[],
  keyword: string,
) {
  const hasWilayahFilter = desaFilters.length > 0 || kelompokFilters.length > 0;

  if (mudamudi.asal_peserta === "Pondok" && hasWilayahFilter) {
    return false;
  }

  const matchesDesa =
    desaFilters.length === 0 ||
    (mudamudi.asal_peserta === "Umum" &&
      mudamudi.desa !== null &&
      desaFilters.includes(mudamudi.desa));

  const matchesKelompok =
    kelompokFilters.length === 0 ||
    (mudamudi.asal_peserta === "Umum" &&
      mudamudi.kelompok !== null &&
      kelompokFilters.includes(mudamudi.kelompok));

  const matchesKelas =
    kelasFilters.length === 0 || kelasFilters.includes(mudamudi.kelas);

  const matchesSearch =
    !keyword || mudamudi.nama.toLowerCase().includes(keyword.toLowerCase());

  return matchesDesa && matchesKelompok && matchesKelas && matchesSearch;
}

function mapSnapshotToMudamudi(
  snapshot: SnapshotRekap,
  fallback: MudamudiRekap | null,
): MudamudiRekap | null {
  const asalPeserta =
    snapshot.asal_peserta_snapshot ?? fallback?.asal_peserta ?? null;

  // Jika snapshot lama dan data sumber sama-sama tidak memiliki
  // asal_peserta, data tidak bisa diklasifikasikan secara aman.
  if (!isValidAsalPeserta(asalPeserta)) {
    return null;
  }

  return {
    id: snapshot.mudamudi_id,
    nama: snapshot.nama_snapshot ?? fallback?.nama ?? "Nama tidak tersedia",
    asal_peserta: asalPeserta,
    desa: snapshot.desa_snapshot ?? fallback?.desa ?? null,
    kelompok: snapshot.kelompok_snapshot ?? fallback?.kelompok ?? null,
    kelas: snapshot.kelas_snapshot ?? fallback?.kelas ?? "",
    jenjang: snapshot.jenjang_snapshot ?? fallback?.jenjang ?? null,
    jenis_kelamin:
      snapshot.jenis_kelamin_snapshot ?? fallback?.jenis_kelamin ?? null,
    deleted_at: fallback?.deleted_at ?? null,
  };
}

async function fetchAllMudamudi(
  supabase: Awaited<ReturnType<typeof createClient>>,
) {
  const allData: MudamudiRekap[] = [];

  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("mudamudi")
      .select(
        "id, nama, asal_peserta, desa, kelompok, kelas, jenjang, jenis_kelamin, deleted_at",
      )
      .order("id", { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) {
      return { data: null, error };
    }

    const rows = (data ?? []) as MudamudiRekap[];
    allData.push(...rows);

    if (rows.length < PAGE_SIZE) break;
  }

  return { data: allData, error: null };
}

async function fetchAllKegiatan(
  supabase: Awaited<ReturnType<typeof createClient>>,
  bulan?: string,
  kegiatanId?: number,
) {
  const allData: KegiatanRekap[] = [];

  for (let offset = 0; ; offset += PAGE_SIZE) {
    let query = supabase
      .from("kegiatan")
      .select(
        "id, nama, tanggal_mulai, tanggal_selesai, jam_mulai, jam_selesai, lokasi, asal_peserta, desa, kelompok, kelas, jenjang, jenis_kelamin, target_frozen_at",
      )
      .order("tanggal_mulai", { ascending: false })
      .order("jam_mulai", { ascending: false })
      .range(offset, offset + PAGE_SIZE - 1);

    if (bulan) {
      const match = /^(\d{4})-(\d{2})$/.exec(bulan);

      if (!match) {
        return {
          data: null,
          error: new Error("Format bulan tidak valid."),
        };
      }

      const year = Number(match[1]);
      const month = Number(match[2]);

      if (month < 1 || month > 12) {
        return {
          data: null,
          error: new Error("Format bulan tidak valid."),
        };
      }

      const startDate = `${year}-${String(month).padStart(2, "0")}-01`;

      const endDate = new Date(Date.UTC(year, month, 1))
        .toISOString()
        .slice(0, 10);

      query = query
        .gte("tanggal_mulai", startDate)
        .lt("tanggal_mulai", endDate);
    }

    if (kegiatanId !== undefined) {
      query = query.eq("id", kegiatanId);
    }

    const { data, error } = await query;

    if (error) {
      return { data: null, error };
    }

    const rows = (data ?? []) as KegiatanRekap[];
    allData.push(...rows);

    if (rows.length < PAGE_SIZE) break;
  }

  return { data: allData, error: null };
}

async function fetchSnapshots(
  supabase: Awaited<ReturnType<typeof createClient>>,
  kegiatanIds: number[],
) {
  const allData: SnapshotRekap[] = [];

  if (kegiatanIds.length === 0) {
    return { data: allData, error: null };
  }

  // Chunk ID kegiatan agar query IN tidak terlalu besar.
  for (
    let batchStart = 0;
    batchStart < kegiatanIds.length;
    batchStart += IN_BATCH_SIZE
  ) {
    const batchIds = kegiatanIds.slice(batchStart, batchStart + IN_BATCH_SIZE);

    for (let offset = 0; ; offset += PAGE_SIZE) {
      const { data, error } = await supabase
        .from("kegiatan_mudamudi")
        .select(
          "kegiatan_id, mudamudi_id, nama_snapshot, asal_peserta_snapshot, desa_snapshot, kelompok_snapshot, kelas_snapshot, jenjang_snapshot, jenis_kelamin_snapshot",
        )
        .in("kegiatan_id", batchIds)
        .order("kegiatan_id", { ascending: true })
        .order("mudamudi_id", { ascending: true })
        .range(offset, offset + PAGE_SIZE - 1);

      if (error) {
        return { data: null, error };
      }

      const rows = (data ?? []) as SnapshotRekap[];
      allData.push(...rows);

      if (rows.length < PAGE_SIZE) break;
    }
  }

  return { data: allData, error: null };
}

async function fetchPresensi(
  supabase: Awaited<ReturnType<typeof createClient>>,
  mudamudiIds: number[],
  kegiatanIds: number[],
) {
  const allData: PresensiRekap[] = [];

  if (mudamudiIds.length === 0 || kegiatanIds.length === 0) {
    return { data: allData, error: null };
  }

  // Pecah kedua kelompok ID untuk menghindari query IN yang terlalu besar.
  for (
    let mudamudiStart = 0;
    mudamudiStart < mudamudiIds.length;
    mudamudiStart += IN_BATCH_SIZE
  ) {
    const mudamudiBatch = mudamudiIds.slice(
      mudamudiStart,
      mudamudiStart + IN_BATCH_SIZE,
    );

    for (
      let kegiatanStart = 0;
      kegiatanStart < kegiatanIds.length;
      kegiatanStart += IN_BATCH_SIZE
    ) {
      const kegiatanBatch = kegiatanIds.slice(
        kegiatanStart,
        kegiatanStart + IN_BATCH_SIZE,
      );

      for (let offset = 0; ; offset += PAGE_SIZE) {
        const { data, error } = await supabase
          .from("presensi")
          .select(
            "kegiatan_id, mudamudi_id, status, metode, waktu_checkin, keterangan",
          )
          .in("mudamudi_id", mudamudiBatch)
          .in("kegiatan_id", kegiatanBatch)
          .order("kegiatan_id", { ascending: true })
          .order("mudamudi_id", { ascending: true })
          .range(offset, offset + PAGE_SIZE - 1);

        if (error) {
          return { data: null, error };
        }

        const rows = (data ?? []) as PresensiRekap[];
        allData.push(...rows);

        if (rows.length < PAGE_SIZE) break;
      }
    }
  }

  return { data: allData, error: null };
}

export async function getRekapitulasiPresensi({
  page,
  itemsPerPage,
  search = "",
  bulan,
  kegiatanId,
  desa,
  kelompok,
  kelas,
}: GetRekapitulasiParams) {
  const admin = await requireAdmin();
  const supabase = await createClient();

  const safePage = Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;

  const safeItemsPerPage =
    Number.isFinite(itemsPerPage) && itemsPerPage > 0
      ? Math.min(100, Math.floor(itemsPerPage))
      : 10;

  if (
    kegiatanId !== undefined &&
    (!Number.isInteger(kegiatanId) || kegiatanId <= 0)
  ) {
    return emptyResult(safePage, safeItemsPerPage, "Kegiatan tidak valid.");
  }

  const desaFilters = normalizeFilter(desa);
  const kelompokFilters = normalizeFilter(kelompok);
  const kelasFilters = normalizeFilter(kelas);
  const keyword = search.trim();

  if (
    !admin.isSuperAdmin &&
    admin.desa !== null &&
    desaFilters.some((item) => item !== admin.desa)
  ) {
    return emptyResult(
      safePage,
      safeItemsPerPage,
      "Kamu tidak memiliki akses ke data desa tersebut.",
    );
  }

  // 1. Ambil kegiatan dan seluruh data Muda-Mudi.
  const [kegiatanResult, mudamudiResult] = await Promise.all([
    fetchAllKegiatan(supabase, bulan, kegiatanId),
    fetchAllMudamudi(supabase),
  ]);

  if (kegiatanResult.error) {
    console.error("Gagal mengambil data kegiatan:", kegiatanResult.error);

    return emptyResult(
      safePage,
      safeItemsPerPage,
      "Gagal mengambil data kegiatan.",
    );
  }

  if (mudamudiResult.error) {
    console.error("Gagal mengambil data Muda-Mudi:", mudamudiResult.error);

    return emptyResult(
      safePage,
      safeItemsPerPage,
      "Gagal mengambil data Muda-Mudi.",
    );
  }

  const semuaKegiatan = (kegiatanResult.data ?? []) as KegiatanRekap[];

  const semuaMudamudi = (mudamudiResult.data ?? []) as MudamudiRekap[];

  const kegiatanData = semuaKegiatan.filter((item) =>
    canAccessKegiatan(item, admin.desa, admin.isSuperAdmin),
  );

  // 2. Bekukan snapshot untuk kegiatan yang sudah berakhir.
  for (const item of kegiatanData) {
    if (item.target_frozen_at === null && item.tanggal_selesai) {
      const didFreeze = await freezeKegiatanSnapshotIfNeeded({
        id: item.id,
        tanggal_selesai: item.tanggal_selesai,
        jam_selesai: item.jam_selesai,
        asal_peserta: item.asal_peserta,
        desa: item.desa,
        kelompok: item.kelompok,
        kelas: item.kelas,
        jenjang: item.jenjang,
        jenis_kelamin: item.jenis_kelamin,
        target_frozen_at: item.target_frozen_at,
      });

      if (didFreeze) {
        const { data: refreshed, error: refreshError } = await supabase
          .from("kegiatan")
          .select("target_frozen_at")
          .eq("id", item.id)
          .maybeSingle();

        if (refreshError) {
          console.error(
            `Gagal membaca status snapshot kegiatan ${item.id}:`,
            refreshError,
          );
        } else if (refreshed?.target_frozen_at) {
          item.target_frozen_at = refreshed.target_frozen_at;
        }
      }
    }
  }

  // 3. Ambil snapshot berdasarkan ID kegiatan yang frozen.
  const kegiatanFrozenIds = kegiatanData
    .filter((item) => item.target_frozen_at !== null)
    .map((item) => item.id);

  const snapshotResult = await fetchSnapshots(supabase, kegiatanFrozenIds);

  if (snapshotResult.error) {
    console.error(
      "Gagal mengambil snapshot sasaran kegiatan:",
      snapshotResult.error,
    );

    return emptyResult(
      safePage,
      safeItemsPerPage,
      "Gagal mengambil snapshot sasaran kegiatan.",
    );
  }

  const snapshotData = (snapshotResult.data ?? []) as SnapshotRekap[];

  // 4. Buat peta data Muda-Mudi.
  const mudamudiMap = new Map<number, MudamudiRekap>();

  for (const item of semuaMudamudi) {
    mudamudiMap.set(item.id, item);
  }

  // 5. Buat daftar peserta yang pernah masuk snapshot.
  // Snapshot tetap terikat ke kegiatan_id masing-masing.
  const snapshotTargetMap = new Map<number, Set<number>>();

  for (const snapshot of snapshotData) {
    if (!snapshotTargetMap.has(snapshot.kegiatan_id)) {
      snapshotTargetMap.set(snapshot.kegiatan_id, new Set<number>());
    }

    snapshotTargetMap.get(snapshot.kegiatan_id)!.add(snapshot.mudamudi_id);
  }

  // 6. Buat data tampilan Muda-Mudi.
  //
  // Data aktif memakai profil terkini.
  // Data yang sudah dihapus memakai snapshot terbaru hanya
  // untuk mempertahankan identitas dalam daftar rekap.
  // Snapshot untuk menentukan target kegiatan tetap memakai
  // snapshot masing-masing kegiatan pada langkah berikutnya.
  const latestSnapshotByMudamudi = new Map<number, SnapshotRekap>();

  const kegiatanFrozenOrder = [...kegiatanData]
    .filter((item) => item.target_frozen_at !== null)
    .sort((a, b) => {
      const dateA = new Date(a.target_frozen_at!).getTime();

      const dateB = new Date(b.target_frozen_at!).getTime();

      return dateB - dateA;
    });

  for (const kegiatan of kegiatanFrozenOrder) {
    for (const snapshot of snapshotData) {
      if (
        snapshot.kegiatan_id !== kegiatan.id ||
        latestSnapshotByMudamudi.has(snapshot.mudamudi_id)
      ) {
        continue;
      }

      latestSnapshotByMudamudi.set(snapshot.mudamudi_id, snapshot);
    }
  }

  const mudamudiDataMap = new Map<number, MudamudiRekap>();

  // Masukkan seluruh profil Muda-Mudi yang masih ada.
  for (const mudamudi of semuaMudamudi) {
    if (
      mudamudi.deleted_at !== null &&
      !latestSnapshotByMudamudi.has(mudamudi.id)
    ) {
      continue;
    }

    let effectiveMudamudi = mudamudi;

    // Untuk data yang sudah dihapus, snapshot dipakai sebagai
    // sumber identitas terakhir. Untuk data aktif, profil terkini
    // tetap diprioritaskan.
    if (mudamudi.deleted_at !== null) {
      const snapshot = latestSnapshotByMudamudi.get(mudamudi.id);

      if (snapshot) {
        const resolved = mapSnapshotToMudamudi(snapshot, mudamudi);

        if (resolved) {
          effectiveMudamudi = resolved;
        }
      }
    }

    if (
      matchesFilters(
        effectiveMudamudi,
        desaFilters,
        kelompokFilters,
        kelasFilters,
        keyword,
      )
    ) {
      mudamudiDataMap.set(effectiveMudamudi.id, effectiveMudamudi);
    }
  }

  // Snapshot-only fallback:
  // tetap tampilkan peserta snapshot jika profil Muda-Mudi
  // sudah tidak ditemukan pada tabel utama.
  for (const snapshot of snapshotData) {
    if (mudamudiDataMap.has(snapshot.mudamudi_id)) {
      continue;
    }

    const resolved = mapSnapshotToMudamudi(snapshot, null);

    if (!resolved) {
      console.error("[REKAP] Snapshot tidak dapat dipulihkan:", {
        kegiatanId: snapshot.kegiatan_id,
        mudamudiId: snapshot.mudamudi_id,
        snapshot,
      });

      continue;
    }

    if (
      matchesFilters(
        resolved,
        desaFilters,
        kelompokFilters,
        kelasFilters,
        keyword,
      )
    ) {
      mudamudiDataMap.set(resolved.id, resolved);
    }
  }

  const mudamudiData = [...mudamudiDataMap.values()].sort((a, b) =>
    a.nama.localeCompare(b.nama, "id"),
  );

  // 7. Pagination peserta.
  const totalItems = mudamudiData.length;

  const totalPages =
    totalItems === 0 ? 0 : Math.ceil(totalItems / safeItemsPerPage);

  const currentPage = totalPages > 0 ? Math.min(safePage, totalPages) : 1;

  const from = (currentPage - 1) * safeItemsPerPage;

  const to = from + safeItemsPerPage;

  const mudamudiDataPaginated = mudamudiData.slice(from, to);

  const mudamudiIds = mudamudiDataPaginated.map((item) => item.id);

  const kegiatanIds = kegiatanData.map((item) => item.id);

  // 8. Ambil seluruh presensi untuk halaman yang aktif.
  const presensiResult = await fetchPresensi(
    supabase,
    mudamudiIds,
    kegiatanIds,
  );

  if (presensiResult.error) {
    console.error("Gagal mengambil data presensi:", presensiResult.error);

    return emptyResult(
      currentPage,
      safeItemsPerPage,
      "Gagal mengambil data presensi.",
      totalItems,
      totalPages,
    );
  }

  const presensiData = (presensiResult.data ?? []) as PresensiRekap[];

  const presensiMap = new Map<string, PresensiRekap>();

  for (const item of presensiData) {
    presensiMap.set(`${item.kegiatan_id}:${item.mudamudi_id}`, item);
  }

  // 9. Susun data kehadiran berdasarkan target masing-masing kegiatan.
  const kehadiran = kegiatanData.flatMap((kegiatan) =>
    mudamudiDataPaginated.map((mudamudi) => {
      const key = `${kegiatan.id}:${mudamudi.id}`;

      const presensi = presensiMap.get(key);

      let targeted = false;

      if (kegiatan.target_frozen_at !== null) {
        // Kegiatan frozen: gunakan snapshot kegiatan itu sendiri.
        targeted =
          snapshotTargetMap.get(kegiatan.id)?.has(mudamudi.id) ?? false;
      } else {
        // Kegiatan belum frozen: gunakan target terkini.
        // Data yang sudah dihapus tidak menjadi target aktif.
        targeted =
          mudamudi.deleted_at === null &&
          isMudamudiTargeted(kegiatan, mudamudi);
      }

      if (!targeted) {
        return {
          kegiatan_id: kegiatan.id,
          mudamudi_id: mudamudi.id,
          status: "tidak_berlaku" as RekapitulasiStatus,
          metode: null,
          waktu_checkin: null,
          keterangan: null,
        };
      }

      return {
        kegiatan_id: kegiatan.id,
        mudamudi_id: mudamudi.id,
        status: (presensi?.status ?? "alpa") as RekapitulasiStatus,
        metode: (presensi?.metode ?? null) as PresensiMetode | null,
        waktu_checkin: presensi?.waktu_checkin ?? null,
        keterangan: presensi?.keterangan ?? null,
      };
    }),
  );

  // 10. Susun hasil akhir.
  const result: RekapitulasiPresensi = {
    mudamudi: mudamudiDataPaginated.map((item) => ({
      id: item.id,
      nama: item.nama,
      asal_peserta: item.asal_peserta,

      // Output lama tetap menggunakan string untuk desa/kelompok.
      // Pondok yang memang tidak memiliki keduanya dikirim sebagai "".
      desa: item.desa ?? "",
      kelompok: item.kelompok ?? "",

      kelas: item.kelas,
      jenjang: item.jenjang,
      jenis_kelamin: item.jenis_kelamin,
    })),
    kegiatan: kegiatanData.map(mapKegiatan),
    kehadiran,
  };

  return {
    data: result,
    pagination: {
      page: currentPage,
      itemsPerPage: safeItemsPerPage,
      totalItems,
      totalPages,
    },
  };
}

export async function getRekapitulasiKegiatanExportOptions() {
  const admin = await requireAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("kegiatan")
    .select(
      "id, nama, tanggal_mulai, tanggal_selesai, jam_mulai, jam_selesai, lokasi, asal_peserta, desa, kelompok, kelas, jenjang, jenis_kelamin, target_frozen_at",
    )
    .order("tanggal_mulai", { ascending: false })
    .order("jam_mulai", { ascending: false });

  if (error) {
    console.error("Gagal mengambil opsi kegiatan ekspor:", error);

    return {
      error: "Gagal mengambil pilihan kegiatan ekspor.",
    };
  }

  const kegiatan = ((data ?? []) as KegiatanRekap[])
    .filter((item) => canAccessKegiatan(item, admin.desa, admin.isSuperAdmin))
    .map(mapKegiatan);

  return { data: kegiatan };
}
