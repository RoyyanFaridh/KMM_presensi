"use server";

import { createAdminClient } from "../supabase/admin";
import { isKegiatanBerakhir } from "./helpers";
import { isMudamudiTargeted } from "./target";

type AsalPeserta = "Umum" | "Pondok";

type KegiatanSnapshotInput = {
  id: number;
  tanggal_selesai: string;
  jam_selesai: string;
  asal_peserta: AsalPeserta[] | null;
  desa: string[] | null;
  kelompok: string[] | null;
  kelas: string[] | null;
  jenjang: string[] | null;
  jenis_kelamin: string | null;
  target_frozen_at?: string | null;
};

type MudamudiSnapshotData = {
  id: string;
  nama: string;
  asal_peserta: AsalPeserta;
  desa: string;
  kelompok: string;
  kelas: string;
  jenjang: string | null;
  jenis_kelamin: string | null;
};

/**
 * Membekukan snapshot peserta (kegiatan_mudamudi) jika kegiatan sudah berakhir
 * dan target_frozen_at masih bernilai NULL.
 *
 * Operasi ini bersifat idempoten dan aman dijalankan berulang kali.
 */
export async function freezeKegiatanSnapshotIfNeeded(
  kegiatan: KegiatanSnapshotInput,
): Promise<boolean> {
  // Snapshot sudah dibekukan.
  if (
    kegiatan.target_frozen_at !== null &&
    kegiatan.target_frozen_at !== undefined
  ) {
    return false;
  }

  // Kegiatan belum berakhir.
  if (!isKegiatanBerakhir(kegiatan.tanggal_selesai, kegiatan.jam_selesai)) {
    return false;
  }

  const adminClient = createAdminClient();

  // Verifikasi ulang status freeze di database.
  const { data: currentKegiatan, error: checkError } = await adminClient
    .from("kegiatan")
    .select("id, target_frozen_at")
    .eq("id", kegiatan.id)
    .single();

  if (
    checkError ||
    !currentKegiatan ||
    currentKegiatan.target_frozen_at !== null
  ) {
    return false;
  }

  // 1. Ambil seluruh generus aktif (tanpa soft-deleted).
  const { data: allMudamudi, error: mudamudiError } = await adminClient
    .from("mudamudi")
    .select(
      "id, nama, asal_peserta, desa, kelompok, kelas, jenjang, jenis_kelamin",
    )
    .is("deleted_at", null);

  if (mudamudiError || !allMudamudi) {
    console.error(
      "[freezeKegiatanSnapshot] Gagal mengambil data mudamudi:",
      mudamudiError,
    );
    return false;
  }

  // 2. Filter generus berdasarkan seluruh kriteria sasaran kegiatan.
  // Termasuk asal_peserta (Umum/Pondok).
  const targetedMudamudi = allMudamudi.filter((m) =>
    isMudamudiTargeted(
      {
        asal_peserta: kegiatan.asal_peserta,
        desa: kegiatan.desa,
        kelompok: kegiatan.kelompok,
        kelas: kegiatan.kelas,
        jenjang: kegiatan.jenjang,
        jenis_kelamin: kegiatan.jenis_kelamin,
      },
      m,
    ),
  );

  // 3. Ambil riwayat presensi yang sudah tercatat untuk kegiatan ini.
  // Peserta yang sudah presensi tetap dimasukkan ke snapshot meskipun
  // datanya berubah setelah presensi dilakukan.
  const { data: presensiRows, error: presensiError } = await adminClient
    .from("presensi")
    .select("mudamudi_id")
    .eq("kegiatan_id", kegiatan.id);

  if (presensiError) {
    console.error(
      "[freezeKegiatanSnapshot] Gagal mengambil riwayat presensi:",
      presensiError,
    );
    return false;
  }

  const presensiMudamudiIds = new Set(
    (presensiRows ?? []).map((p) => p.mudamudi_id),
  );

  // Cari peserta yang sudah presensi tetapi tidak masuk hasil filter target.
  const targetedIds = new Set(targetedMudamudi.map((m) => m.id));

  const extraMudamudiIds = [...presensiMudamudiIds].filter(
    (id) => !targetedIds.has(id),
  );

  let extraMudamudi: MudamudiSnapshotData[] = [];

  if (extraMudamudiIds.length > 0) {
    const { data: extraData, error: extraError } = await adminClient
      .from("mudamudi")
      .select(
        "id, nama, asal_peserta, desa, kelompok, kelas, jenjang, jenis_kelamin",
      )
      .in("id", extraMudamudiIds);

    if (extraError) {
      console.error(
        "[freezeKegiatanSnapshot] Gagal mengambil data peserta tambahan:",
        extraError,
      );
      return false;
    }

    extraMudamudi = (extraData ?? []) as MudamudiSnapshotData[];
  }

  const finalMudamudiList = [
    ...targetedMudamudi,
    ...extraMudamudi,
  ] as MudamudiSnapshotData[];

  // 4. Siapkan data snapshot.
  // asal_peserta_snapshot menyimpan asal peserta pada saat snapshot dibuat.
  const snapshotRows = finalMudamudiList.map((m) => ({
    kegiatan_id: kegiatan.id,
    mudamudi_id: m.id,
    nama_snapshot: m.nama,
    asal_peserta_snapshot: m.asal_peserta,
    desa_snapshot: m.desa,
    kelompok_snapshot: m.kelompok,
    kelas_snapshot: m.kelas,
    jenjang_snapshot: m.jenjang ?? null,
    jenis_kelamin_snapshot: m.jenis_kelamin ?? null,
  }));

  if (snapshotRows.length > 0) {
    // Upsert berdasarkan kombinasi kegiatan_id dan mudamudi_id.
    const { error: insertError } = await adminClient
      .from("kegiatan_mudamudi")
      .upsert(snapshotRows, {
        onConflict: "kegiatan_id,mudamudi_id",
      });

    if (insertError) {
      console.error(
        "[freezeKegiatanSnapshot] Gagal insert snapshot:",
        insertError,
      );
      return false;
    }
  }

  // 5. Tandai kegiatan sebagai sudah dibekukan.
  const frozenAt = new Date().toISOString();

  const { error: updateError } = await adminClient
    .from("kegiatan")
    .update({ target_frozen_at: frozenAt })
    .eq("id", kegiatan.id)
    .is("target_frozen_at", null);

  if (updateError) {
    console.error(
      "[freezeKegiatanSnapshot] Gagal update target_frozen_at:",
      updateError,
    );
    return false;
  }

  return true;
}
