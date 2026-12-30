import type { KegiatanSesi, KegiatanSesiInput } from "../presensi/types";

export type AsalPeserta = "Umum" | "Pondok";

export type KategoriKegiatan = "peserta" | "panitia";

export type Panitia = {
  id: number;
  mudamudi_id: number;
  nama: string;
  sie: string;
};

export type PanitiaInput = {
  mudamudi_id: number;
  sie: string;
};

/**
 * Data kegiatan beserta konfigurasi sesi presensi.
 *
 * Kegiatan lama tetap valid tanpa properti sesi.
 */
export type Kegiatan = {
  id: number;
  nama: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  jam_mulai: string;
  jam_selesai: string;
  lokasi: string;

  desa: string[] | null;
  kelompok: string[] | null;
  asal_peserta: AsalPeserta[];
  kelas: string[] | null;
  jenjang: string[] | null;
  jenis_kelamin: string | null;

  created_at: string | null;

  created_by?: string | null;
  creator_nama?: string | null;
  creator_desa?: string | null;
  creator_label?: string;

  /**
   * Daftar sesi presensi kegiatan.
   *
   * - undefined / []: kegiatan lama atau belum menggunakan sesi.
   * - Berisi satu atau lebih sesi: kegiatan menggunakan presensi sesi.
   */
  sesi?: KegiatanSesi[];
};

/**
 * Input sesi ketika membuat atau mengedit kegiatan.
 */
export type KegiatanSesiFormInput = KegiatanSesiInput;

/**
 * Data panitia sekaligus sesi untuk kebutuhan form.
 */
export type KegiatanFormInput = {
  nama: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  jam_mulai: string;
  jam_selesai: string;
  lokasi: string;

  desa: string[] | null;
  kelompok: string[] | null;
  asal_peserta: AsalPeserta[];
  kelas: string[] | null;
  jenjang: string[] | null;
  jenis_kelamin: string | null;

  panitia: PanitiaInput[];

  /**
   * Tidak wajib diisi untuk mempertahankan kompatibilitas
   * dengan form kegiatan satu kali presensi.
   */
  sesi?: KegiatanSesiFormInput[];
};

export type ModalState =
  | null
  | { type: "add" }
  | { type: "edit"; data: Kegiatan }
  | { type: "delete"; data: Kegiatan };

export type FieldErrors = {
  nama?: string;
  tanggal_mulai?: string;
  tanggal_selesai?: string;
  jam_mulai?: string;
  jam_selesai?: string;
  lokasi?: string;
  desa?: string;
  kelompok?: string;
  asal_peserta?: string;
  kelas?: string;
  jenjang?: string;
  jenis_kelamin?: string;
  panitia?: string;
  sesi?: string;
};

export type SortKey =
  | "nama"
  | "tanggal_mulai"
  | "tanggal_selesai"
  | "jam_mulai"
  | "lokasi"
  | "created_at";

export type SortConfig = {
  key: SortKey;
  direction: "asc" | "desc";
} | null;

export type PerPageOption = 10 | 50 | 100;
