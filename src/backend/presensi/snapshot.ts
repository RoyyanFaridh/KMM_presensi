"use server";

import { createAdminClient } from "../supabase/admin";
import { isKegiatanBerakhir } from "./helpers";
import { isMudamudiTargeted } from "./target";

type KegiatanSnapshotInput = {
  id: number;
  tanggal_selesai: string;
  jam_selesai: string;
  desa: string[] | null;
  kelompok: string[] | null;
  kelas: string[] | null;
  jenjang: string[] | null;
  jenis_kelamin: string | null;
  target_frozen_at?: string | null;
};

/**
 * Membekukan snapshot peserta (kegiatan_mudamudi) jika kegiatan sudah berakhir
 * dan target_frozen_at masih bernilai NULL.
 * Operasi ini bersifat idempoten dan aman dijalankan berulang kali.
 */
export async function freezeKegiatanSnapshotIfNeeded(
  kegiatan: KegiatanSnapshotInput,
): Promise<boolean> {
  if (kegiatan.target_frozen_at !== null && kegiatan.target_frozen_at !== undefined) {
    return false;
  }

  if (!isKegiatanBerakhir(kegiatan.tanggal_selesai, kegiatan.jam_selesai)) {
    return false;
  }

  const adminClient = createAdminClient();

  // Re-verify in DB to prevent concurrent freeze race conditions
  const { data: currentKegiatan, error: checkError } = await adminClient
    .from("kegiatan")
    .select("id, target_frozen_at")
    .eq("id", kegiatan.id)
    .single();

  if (checkError || !currentKegiatan || currentKegiatan.target_frozen_at !== null) {
    return false;
  }

  // 1. Ambil seluruh generus aktif (tanpa soft-deleted)
  const { data: allMudamudi, error: mudamudiError } = await adminClient
    .from("mudamudi")
    .select("id, nama, desa, kelompok, kelas, jenjang, jenis_kelamin")
    .is("deleted_at", null);

  if (mudamudiError || !allMudamudi) {
    console.error("[freezeKegiatanSnapshot] Gagal mengambil data mudamudi:", mudamudiError);
    return false;
  }

  // 2. Filter generus yang memenuhi kriteria sasaran kegiatan
  const targetedMudamudi = allMudamudi.filter((m) =>
    isMudamudiTargeted(
      {
        desa: kegiatan.desa,
        kelompok: kegiatan.kelompok,
        kelas: kegiatan.kelas,
        jenjang: kegiatan.jenjang,
        jenis_kelamin: kegiatan.jenis_kelamin,
      },
      m,
    ),
  );

  // 3. Ambil juga riwayat presensi yang sudah tercatat untuk kegiatan ini,
  // agar generus yang sudah presensi tidak hilang dari snapshot meskipun datanya sempat diubah
  const { data: presensiRows } = await adminClient
    .from("presensi")
    .select("mudamudi_id")
    .eq("kegiatan_id", kegiatan.id);

  const presensiMudamudiIds = new Set((presensiRows ?? []).map((p) => p.mudamudi_id));

  // Ambil data untuk presensiMudamudi yang mungkin tidak masuk targeted (misal data diubah setelah presensi)
  const extraMudamudiIds = [...presensiMudamudiIds].filter(
    (id) => !targetedMudamudi.some((m) => m.id === id),
  );

  let extraMudamudi: typeof allMudamudi = [];
  if (extraMudamudiIds.length > 0) {
    const { data: extraData } = await adminClient
      .from("mudamudi")
      .select("id, nama, desa, kelompok, kelas, jenjang, jenis_kelamin")
      .in("id", extraMudamudiIds);
    extraMudamudi = extraData ?? [];
  }

  const finalMudamudiList = [...targetedMudamudi, ...extraMudamudi];

  // 4. Siapkan batch snapshot
  const snapshotRows = finalMudamudiList.map((m) => ({
    kegiatan_id: kegiatan.id,
    mudamudi_id: m.id,
    nama_snapshot: m.nama,
    desa_snapshot: m.desa,
    kelompok_snapshot: m.kelompok,
    kelas_snapshot: m.kelas,
    jenjang_snapshot: m.jenjang ?? null,
    jenis_kelamin_snapshot: m.jenis_kelamin ?? null,
  }));

  if (snapshotRows.length > 0) {
    // Insert snapshot jika belum ada (upsert on conflict kegiatan_id, mudamudi_id)
    const { error: insertError } = await adminClient
      .from("kegiatan_mudamudi")
      .upsert(snapshotRows, { onConflict: "kegiatan_id,mudamudi_id" });

    if (insertError) {
      console.error("[freezeKegiatanSnapshot] Gagal insert snapshot:", insertError);
      return false;
    }
  }

  // 5. Update target_frozen_at pada tabel kegiatan
  const frozenAt = new Date().toISOString();
  const { error: updateError } = await adminClient
    .from("kegiatan")
    .update({ target_frozen_at: frozenAt })
    .eq("id", kegiatan.id)
    .is("target_frozen_at", null);

  if (updateError) {
    console.error("[freezeKegiatanSnapshot] Gagal update target_frozen_at:", updateError);
    return false;
  }

  return true;
}
