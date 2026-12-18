import { FieldErrors } from "./types";
import {
  ASAL_PESERTA_OPTIONS,
  DESA_OPTIONS,
  KELOMPOK_BY_DESA,
} from "./constants";

export function validateClient(
  nama: string,
  desa: string,
  kelas: string,
  kelompok: string,
  jenisKelamin: string,
  tahunLahirRaw: string,
  asalPeserta: string = "Umum",
): FieldErrors {
  const errors: FieldErrors = {};

  // Nama
  if (!nama.trim()) {
    errors.nama = "Nama wajib diisi";
  } else if (/\d/.test(nama)) {
    errors.nama = "Nama tidak boleh mengandung angka";
  }

  // Desa
  if (!desa) {
    errors.desa = "Desa wajib dipilih";
  } else if (!DESA_OPTIONS.includes(desa as (typeof DESA_OPTIONS)[number])) {
    errors.desa = "Desa tidak valid";
  }

  // Kelompok
  if (!kelompok) {
    errors.kelompok = "Kelompok wajib dipilih";
  } else if (
    desa &&
    DESA_OPTIONS.includes(desa as (typeof DESA_OPTIONS)[number])
  ) {
    const kelompokOptions =
      KELOMPOK_BY_DESA[desa as keyof typeof KELOMPOK_BY_DESA];

    if (!kelompokOptions.includes(kelompok as never)) {
      errors.kelompok = "Kelompok tidak sesuai dengan desa";
    }
  }

  // Asal Peserta
  if (
    !ASAL_PESERTA_OPTIONS.includes(
      asalPeserta as (typeof ASAL_PESERTA_OPTIONS)[number],
    )
  ) {
    errors.asal_peserta = "Asal peserta wajib dipilih";
  }

  // Jenis Kelamin
  if (!jenisKelamin) {
    errors.jenis_kelamin = "Jenis kelamin wajib dipilih";
  }

  // Tahun lahir opsional.
  // Jika diisi, pastikan nilainya berupa tahun yang wajar.
  if (tahunLahirRaw.trim() !== "") {
    const tahunLahir = Number(tahunLahirRaw);
    const currentYear = new Date().getFullYear();

    if (
      !Number.isInteger(tahunLahir) ||
      tahunLahir < 1900 ||
      tahunLahir > currentYear
    ) {
      errors.tahun_lahir = `Tahun lahir harus berupa angka antara 1900 dan ${currentYear}`;
    }
  }

  return errors;
}
