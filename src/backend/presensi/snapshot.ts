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

function isValidAsalPeserta(value: string | null): value is AsalPeserta {
  return value === "Umum" || value === "Pondok";
}

/**
 * Membekukan snapshot peserta (kegiatan_mudamudi) jika kegiatan sudah berakhir
 * dan target_frozen_at masih bernilai NULL.
 *
 * Peserta yang sudah presensi tetap disimpan meskipun datanya berubah
 * sehingga tidak lagi memenuhi kriteria target kegiatan.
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

  // 1. Verifikasi ulang status freeze di database.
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

  if (currentKegiatan.target_frozen_at !== null) {
    return false;
  }

  // 2. Ambil seluruh Muda-Mudi aktif.
  // Jangan filter desa atau kelompok di query karena peserta Pondok
  // memang memiliki desa dan kelompok bernilai NULL.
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

  // 3. Buang data dengan asal peserta tidak valid.
  const validMudamudi = (allMudamudi as MudamudiSnapshotData[]).filter((m) =>
    isValidAsalPeserta(m.asal_peserta),
  );

  // 4. Filter Muda-Mudi berdasarkan kriteria target kegiatan.
  // Pemeriksaan desa, kelompok, dan jenjang untuk Pondok ditangani
  // oleh isMudamudiTargeted.
  const targetKegiatan = {
    asal_peserta: kegiatan.asal_peserta,
    desa: kegiatan.desa,
    kelompok: kegiatan.kelompok,
    kelas: kegiatan.kelas,
    jenjang: kegiatan.jenjang,
    jenis_kelamin: kegiatan.jenis_kelamin,
  };

  const targetedMudamudi = validMudamudi.filter((m) =>
    isMudamudiTargeted(targetKegiatan, m),
  );

  // 5. Ambil seluruh riwayat presensi kegiatan.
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

  // 6. Pertahankan peserta yang sudah presensi meskipun tidak lagi
  // memenuhi kriteria target kegiatan.
  const targetedIds = new Set(targetedMudamudi.map((m) => m.id));

  const extraMudamudiIds = [...presensiMudamudiIds].filter(
    (id) => !targetedIds.has(id),
  );

  const extraMudamudi = validMudamudi.filter((m) =>
    extraMudamudiIds.includes(m.id),
  );

  // 7. Gabungkan peserta sasaran dan peserta tambahan.
  // Map memastikan tidak ada ID peserta yang tersimpan dua kali.
  const finalMudamudiList = [
    ...new Map(
      [...targetedMudamudi, ...extraMudamudi].map((m) => [m.id, m]),
    ).values(),
  ];

  // 8. Siapkan data snapshot.
  const snapshotRows = finalMudamudiList.map((m) => ({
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

  // 9. Simpan snapshot peserta.
  if (snapshotRows.length > 0) {
    const { error: insertError } = await adminClient
      .from("kegiatan_mudamudi")
      .upsert(snapshotRows, {
        onConflict: "kegiatan_id,mudamudi_id",
      });

    if (insertError) {
      console.error(
        "[freezeKegiatanSnapshot] Gagal menyimpan snapshot:",
        insertError,
      );
      return false;
    }
  }

  // 10. Tandai kegiatan sebagai sudah dibekukan.
  const frozenAt = new Date().toISOString();

  const { data: updatedKegiatan, error: updateError } = await adminClient
    .from("kegiatan")
    .update({ target_frozen_at: frozenAt })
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
      "[freezeKegiatanSnapshot] Kegiatan tidak berhasil ditandai sebagai frozen.",
    );
    return false;
  }

  return true;
}
