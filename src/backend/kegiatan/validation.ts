import { ASAL_PESERTA_OPTIONS, JENJANG_BY_KELAS } from "../mudamudi/constants";

import type { FieldErrors } from "./types";

export function validateClient(
  nama: string,
  tanggalMulai: string,
  tanggalSelesai: string,
  jamMulai: string,
  jamSelesai: string,
  lokasi: string,
  desa: string[],
  kelas: string[],
  jenjang: string[],
  jenisKelamin: string,
  asalPeserta: string[] = ["Umum"],
): FieldErrors {
  const errors: FieldErrors = {};

  // Validasi nama kegiatan
  if (!nama.trim()) {
    errors.nama = "Nama kegiatan wajib diisi.";
  }

  // Validasi tanggal
  if (!tanggalMulai) {
    errors.tanggal_mulai = "Tanggal mulai wajib diisi.";
  }

  if (!tanggalSelesai) {
    errors.tanggal_selesai = "Tanggal selesai wajib diisi.";
  }

  if (tanggalMulai && tanggalSelesai && tanggalSelesai < tanggalMulai) {
    errors.tanggal_selesai =
      "Tanggal selesai harus setelah atau sama dengan tanggal mulai.";
  }

  // Validasi jam
  if (!jamMulai) {
    errors.jam_mulai = "Jam mulai wajib diisi.";
  }

  if (!jamSelesai) {
    errors.jam_selesai = "Jam selesai wajib diisi.";
  }

  if (
    tanggalMulai &&
    tanggalSelesai &&
    tanggalMulai === tanggalSelesai &&
    jamMulai &&
    jamSelesai &&
    jamSelesai <= jamMulai
  ) {
    errors.jam_selesai = "Jam selesai harus setelah jam mulai.";
  }

  // Validasi lokasi
  if (!lokasi.trim()) {
    errors.lokasi = "Lokasi kegiatan wajib diisi.";
  }

  // Validasi desa sasaran
  if (!Array.isArray(desa)) {
    errors.desa = "Data desa tidak valid.";
  } else if (desa.length === 0) {
    errors.desa = "Pilih minimal satu desa.";
  }

  // Validasi asal peserta
  if (!Array.isArray(asalPeserta)) {
    errors.asal_peserta = "Data asal peserta tidak valid.";
  } else if (asalPeserta.length === 0) {
    errors.asal_peserta = "Pilih minimal satu asal peserta.";
  } else if (
    !asalPeserta.every((value) =>
      ASAL_PESERTA_OPTIONS.includes(
        value as (typeof ASAL_PESERTA_OPTIONS)[number],
      ),
    ) ||
    new Set(asalPeserta).size !== asalPeserta.length
  ) {
    errors.asal_peserta = "Pilihan asal peserta tidak valid.";
  }

  // Validasi kelas sasaran
  if (!Array.isArray(kelas)) {
    errors.kelas = "Data kelas tidak valid.";
  } else if (kelas.length === 0) {
    errors.kelas = "Pilih minimal satu kelas peserta.";
  }

  // Validasi jenjang sasaran
  if (!Array.isArray(jenjang)) {
    errors.jenjang = "Data jenjang tidak valid.";
  } else if (Array.isArray(kelas) && kelas.length > 0) {
    const allowedJenjang = kelas.flatMap(
      (k) => JENJANG_BY_KELAS[k as keyof typeof JENJANG_BY_KELAS] ?? [],
    );

    if (
      !jenjang.every((value) => allowedJenjang.includes(value as never)) ||
      new Set(jenjang).size !== jenjang.length
    ) {
      errors.jenjang =
        "Pilihan jenjang tidak valid atau tidak sesuai dengan kelas.";
    } else {
      for (const k of kelas) {
        const list = JENJANG_BY_KELAS[k as keyof typeof JENJANG_BY_KELAS] ?? [];

        if (list.length > 0 && !list.some((j) => jenjang.includes(j))) {
          errors.jenjang = `Pilih minimal satu jenjang untuk kelas ${k}.`;
          break;
        }
      }
    }
  }

  // Validasi jenis kelamin
  if (
    typeof jenisKelamin !== "string" ||
    !["", "Laki-laki", "Perempuan"].includes(jenisKelamin)
  ) {
    errors.jenis_kelamin = "Pilihan jenis kelamin tidak valid.";
  }

  return errors;
}
