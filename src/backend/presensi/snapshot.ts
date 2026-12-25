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
  id: number;
  nama: string;
  asal_peserta: AsalPeserta;
  desa: string | null;
  kelompok: string | null;
  kelas: string;
  jenjang: string | null;
  jenis_kelamin: string | null;
};

type SnapshotRow = {
  kegiatan_id: number;
  mudamudi_id: number;
  nama_snapshot: string;
  asal_peserta_snapshot: AsalPeserta;
  desa_snapshot: string | null;
  kelompok_snapshot: string | null;
  kelas_snapshot: string;
  jenjang_snapshot: string | null;
  jenis_kelamin_snapshot: string | null;
};

const SNAPSHOT_BATCH_SIZE = 500;

function isValidAsalPeserta(value: string | null): value is AsalPeserta {
  return value === "Umum" || value === "Pondok";
}

/**
 * Membekukan snapshot peserta jika kegiatan sudah berakhir
 * dan target_frozen_at masih NULL.
 *
 * Prinsip:
 * - Peserta yang sesuai target tetap dimasukkan.
 * - Peserta yang sudah presensi tetap dipertahankan.
 * - Snapshot lama tidak dihapus.
 * - Snapshot lama yang atributnya NULL dilengkapi jika data
 *   Muda-Mudi terkait masih tersedia dan aktif.
 * - Peserta yang sudah dihapus dari tabel mudamudi tetapi
 *   masih memiliki snapshot tetap dipertahankan.
 */
export async function freezeKegiatanSnapshotIfNeeded(
  kegiatan: KegiatanSnapshotInput,
): Promise<boolean> {
  // 1. Snapshot sudah dibekukan.
  if (kegiatan.target_frozen_at != null) {
    return false;
  }

  // 2. Kegiatan belum berakhir.
  if (!isKegiatanBerakhir(kegiatan.tanggal_selesai, kegiatan.jam_selesai)) {
    return false;
  }

  const adminClient = createAdminClient();

  // 3. Verifikasi ulang status freeze di database.
  const { data: currentKegiatan, error: checkError } = await adminClient
    .from("kegiatan")
    .select("id, target_frozen_at")
    .eq("id", kegiatan.id)
    .maybeSingle();

  if (checkError || !currentKegiatan) {
    console.error(
      "[freezeKegiatanSnapshot] Gagal memeriksa kegiatan:",
      checkError,
    );
    return false;
  }

  if (currentKegiatan.target_frozen_at != null) {
    return false;
  }

  // 4. Ambil ID peserta yang sudah tercatat di snapshot lama.
  // Data ini tidak boleh dihapus, termasuk jika peserta sudah
  // tidak aktif atau tidak lagi memenuhi target.
  const { data: existingSnapshot, error: snapshotError } = await adminClient
    .from("kegiatan_mudamudi")
    .select("mudamudi_id")
    .eq("kegiatan_id", kegiatan.id);

  if (snapshotError) {
    console.error(
      "[freezeKegiatanSnapshot] Gagal mengambil snapshot lama:",
      snapshotError,
    );
    return false;
  }

  const existingSnapshotIds = new Set(
    (existingSnapshot ?? []).map((row) => row.mudamudi_id),
  );

  // 5. Ambil seluruh Muda-Mudi aktif.
  // Jangan membatasi desa atau kelompok karena Pondok
  // memang tidak memiliki desa dan kelompok.
  const { data: allMudamudi, error: mudamudiError } = await adminClient
    .from("mudamudi")
    .select(
      "id, nama, asal_peserta, desa, kelompok, kelas, jenjang, jenis_kelamin",
    )
    .is("deleted_at", null);

  if (mudamudiError || !allMudamudi) {
    console.error(
      "[freezeKegiatanSnapshot] Gagal mengambil data Muda-Mudi:",
      mudamudiError,
    );
    return false;
  }

  // 6. Hanya gunakan asal peserta yang valid.
  const validMudamudi = (allMudamudi as MudamudiSnapshotData[]).filter((m) =>
    isValidAsalPeserta(m.asal_peserta),
  );

  // 7. Siapkan konfigurasi target kegiatan.
  const targetKegiatan = {
    asal_peserta: kegiatan.asal_peserta,
    desa: kegiatan.desa,
    kelompok: kegiatan.kelompok,
    kelas: kegiatan.kelas,
    jenjang: kegiatan.jenjang,
    jenis_kelamin: kegiatan.jenis_kelamin,
  };

  // 8. Ambil peserta yang sesuai target.
  const targetedMudamudi = validMudamudi.filter((m) =>
    isMudamudiTargeted(targetKegiatan, m),
  );

  // 9. Ambil seluruh peserta yang pernah memiliki presensi.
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
    (presensiRows ?? []).map((row) => row.mudamudi_id),
  );

  // 10. Pertahankan peserta yang sudah presensi meskipun
  // tidak lagi memenuhi kriteria target.
  const targetedIds = new Set(targetedMudamudi.map((m) => m.id));

  const extraPresensiMudamudi = validMudamudi.filter(
    (m) => presensiMudamudiIds.has(m.id) && !targetedIds.has(m.id),
  );

  // 11. Lengkapi juga snapshot lama yang masih memiliki
  // data Muda-Mudi aktif.
  //
  // Ini penting untuk memperbaiki snapshot lama yang kolom
  // atributnya NULL tanpa menghapus peserta yang sudah ada.
  const existingActiveMudamudi = validMudamudi.filter((m) =>
    existingSnapshotIds.has(m.id),
  );

  // 12. Gabungkan seluruh peserta tanpa duplikasi.
  const finalMudamudiMap = new Map<number, MudamudiSnapshotData>();

  for (const m of targetedMudamudi) {
    finalMudamudiMap.set(m.id, m);
  }

  for (const m of extraPresensiMudamudi) {
    finalMudamudiMap.set(m.id, m);
  }

  for (const m of existingActiveMudamudi) {
    finalMudamudiMap.set(m.id, m);
  }

  const finalMudamudiList = [...finalMudamudiMap.values()];

  // 13. Siapkan seluruh kolom snapshot.
  const snapshotRows: SnapshotRow[] = finalMudamudiList.map((m) => ({
    kegiatan_id: kegiatan.id,
    mudamudi_id: m.id,
    nama_snapshot: m.nama,
    asal_peserta_snapshot: m.asal_peserta,
    desa_snapshot: m.desa,
    kelompok_snapshot: m.kelompok,
    kelas_snapshot: m.kelas,
    jenjang_snapshot: m.jenjang,
    jenis_kelamin_snapshot: m.jenis_kelamin,
  }));

  // 14. Simpan snapshot secara bertahap.
  // Upsert memperbarui baris yang sudah ada dan memasukkan
  // peserta baru tanpa menghapus baris snapshot lama.
  for (let i = 0; i < snapshotRows.length; i += SNAPSHOT_BATCH_SIZE) {
    const batch = snapshotRows.slice(i, i + SNAPSHOT_BATCH_SIZE);

    const { error: insertError } = await adminClient
      .from("kegiatan_mudamudi")
      .upsert(batch, {
        onConflict: "kegiatan_id,mudamudi_id",
      });

    if (insertError) {
      console.error("[freezeKegiatanSnapshot] Gagal menyimpan snapshot:", {
        batchStart: i,
        error: insertError,
      });

      return false;
    }
  }

  // 15. Verifikasi jumlah snapshot setelah penyimpanan.
  const { count: snapshotCount, error: countError } = await adminClient
    .from("kegiatan_mudamudi")
    .select("mudamudi_id", {
      count: "exact",
      head: true,
    })
    .eq("kegiatan_id", kegiatan.id);

  if (countError || snapshotCount === null) {
    console.error(
      "[freezeKegiatanSnapshot] Gagal memverifikasi snapshot:",
      countError,
    );
    return false;
  }

  // Pastikan semua peserta yang seharusnya masuk snapshot
  // benar-benar sudah tersimpan.
  const { data: savedSnapshot, error: savedError } = await adminClient
    .from("kegiatan_mudamudi")
    .select("mudamudi_id")
    .eq("kegiatan_id", kegiatan.id);

  if (savedError || !savedSnapshot) {
    console.error(
      "[freezeKegiatanSnapshot] Gagal memverifikasi peserta snapshot:",
      savedError,
    );
    return false;
  }

  const savedIds = new Set(savedSnapshot.map((row) => row.mudamudi_id));

  const missingIds = finalMudamudiList
    .filter((m) => !savedIds.has(m.id))
    .map((m) => m.id);

  if (missingIds.length > 0) {
    console.error(
      "[freezeKegiatanSnapshot] Ada peserta yang belum tersimpan:",
      missingIds,
    );
    return false;
  }

  // 16. Tandai kegiatan sebagai frozen setelah seluruh proses
  // penyimpanan dan verifikasi berhasil.
  const frozenAt = new Date().toISOString();

  const { data: updatedKegiatan, error: updateError } = await adminClient
    .from("kegiatan")
    .update({
      target_frozen_at: frozenAt,
    })
    .eq("id", kegiatan.id)
    .is("target_frozen_at", null)
    .select("id")
    .maybeSingle();

  if (updateError) {
    console.error(
      "[freezeKegiatanSnapshot] Gagal memperbarui target_frozen_at:",
      updateError,
    );
    return false;
  }

  if (!updatedKegiatan) {
    console.error(
      "[freezeKegiatanSnapshot] Kegiatan tidak berhasil ditandai frozen.",
    );
    return false;
  }

  console.info("[freezeKegiatanSnapshot] Snapshot berhasil dibekukan:", {
    kegiatanId: kegiatan.id,
    totalTarget: targetedMudamudi.length,
    totalPresensiTambahan: extraPresensiMudamudi.length,
    totalSnapshotLamaAktif: existingActiveMudamudi.length,
    totalSnapshotTersimpan: snapshotCount,
    totalPesertaDiproses: snapshotRows.length,
  });

  return true;
}
