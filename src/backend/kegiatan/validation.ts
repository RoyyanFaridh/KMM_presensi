import { ASAL_PESERTA_OPTIONS, JENJANG_BY_KELAS } from "../mudamudi/constants";

import type { FieldErrors } from "./types";

export type ClientSesiInput = {
  id?: number;
  nama_sesi: string;
  mulai_at: string;
  selesai_at: string;
};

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
  multiSesi = false,
  sesi: ClientSesiInput[] = [],
): FieldErrors {
  const errors: FieldErrors = {};

  // Validasi nama kegiatan
  if (!nama.trim()) {
    errors.nama = "Nama kegiatan wajib diisi.";
  }

  // Validasi jadwal kegiatan
  if (!multiSesi) {
    // Satu sesi menggunakan jadwal utama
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

    if (!jamMulai) {
      errors.jam_mulai = "Jam mulai wajib diisi.";
    }

    if (!jamSelesai) {
      errors.jam_selesai = "Jam selesai wajib diisi.";
    }

    if (tanggalMulai && tanggalSelesai && jamMulai && jamSelesai) {
      const waktuMulai = new Date(`${tanggalMulai}T${jamMulai}:00`).getTime();

      const waktuSelesai = new Date(
        `${tanggalSelesai}T${jamSelesai}:00`,
      ).getTime();

      if (
        Number.isFinite(waktuMulai) &&
        Number.isFinite(waktuSelesai) &&
        waktuSelesai <= waktuMulai
      ) {
        errors.jam_selesai = "Waktu selesai harus setelah waktu mulai.";
      }
    }
  } else {
    // Validasi beberapa sesi
    if (!Array.isArray(sesi)) {
      errors.tanggal_mulai = "Data sesi tidak valid.";
    } else if (sesi.length < 2) {
      errors.tanggal_mulai = "Minimal harus ada dua sesi presensi.";
    } else {
      const parsedSessions: {
        index: number;
        nama: string;
        mulai: number;
        selesai: number;
      }[] = [];

      sesi.forEach((item, index) => {
        const nomorSesi = index + 1;

        if (!item || typeof item !== "object") {
          errors.tanggal_mulai = `Data Sesi ${nomorSesi} tidak valid.`;
          return;
        }

        if (typeof item.nama_sesi !== "string" || !item.nama_sesi.trim()) {
          errors.tanggal_mulai = `Nama Sesi ${nomorSesi} wajib diisi.`;
        }

        if (!item.mulai_at) {
          errors.tanggal_mulai = `Waktu mulai Sesi ${nomorSesi} wajib diisi.`;
        }

        if (!item.selesai_at) {
          errors.tanggal_selesai = `Waktu selesai Sesi ${nomorSesi} wajib diisi.`;
        }

        if (!item.mulai_at || !item.selesai_at) {
          return;
        }

        const waktuMulai = new Date(item.mulai_at).getTime();
        const waktuSelesai = new Date(item.selesai_at).getTime();

        if (!Number.isFinite(waktuMulai) || !Number.isFinite(waktuSelesai)) {
          errors.tanggal_mulai = `Jadwal Sesi ${nomorSesi} tidak valid.`;
          return;
        }

        if (waktuSelesai <= waktuMulai) {
          errors.tanggal_selesai = `Waktu selesai Sesi ${nomorSesi} harus setelah waktu mulai.`;
          return;
        }

        parsedSessions.push({
          index,
          nama: item.nama_sesi.trim(),
          mulai: waktuMulai,
          selesai: waktuSelesai,
        });
      });

      // Validasi urutan dan benturan jadwal
      for (let i = 1; i < parsedSessions.length; i++) {
        const previous = parsedSessions[i - 1];
        const current = parsedSessions[i];

        if (current.mulai < previous.mulai) {
          errors.tanggal_mulai = `Waktu mulai Sesi ${current.index + 1} harus setelah waktu mulai Sesi ${previous.index + 1}.`;
          break;
        }

        if (current.mulai < previous.selesai) {
          errors.tanggal_mulai = `Jadwal Sesi ${current.index + 1} bertabrakan dengan Sesi ${previous.index + 1}.`;
          break;
        }
      }

      // Pastikan semua sesi memiliki jadwal valid
      if (parsedSessions.length !== sesi.length) {
        if (!errors.tanggal_mulai) {
          errors.tanggal_mulai = "Periksa kembali jadwal setiap sesi.";
        }
      }
    }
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
