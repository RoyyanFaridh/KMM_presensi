export type AsalPeserta = "Umum" | "Pondok";

export type KategoriKegiatan = "peserta" | "panitia";

export type PresensiStatus = "hadir" | "terlambat" | "izin" | "sakit" | "alpa";

export type PresensiMetode = "qr" | "manual" | "otomatis";

export type KegiatanSesi = {
  id: number;
  kegiatan_id: number;
  nama_sesi: string;
  urutan: number;
  mulai_at: string;
  selesai_at: string;
  created_at?: string;
  updated_at?: string;
};

export type KegiatanSesiInput = {
  id?: number;
  nama_sesi: string;
  urutan: number;
  mulai_at: string;
  selesai_at: string;
};

export type PresensiSummary = {
  totalHariIni: number;
  kegiatanAktif: number;
  totalKegiatanHariIni: number;
};

export type KegiatanPresensi = {
  id: number;
  nama: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  jam_mulai: string;
  jam_selesai: string;
  lokasi: string;
  totalPresensi: number;
  sesi?: KegiatanSesi[];
};

export type PresensiTerbaru = {
  id: number;
  namaPeserta: string;
  namaKegiatan: string;
  waktuCheckin: string;
  lokasi: string;
};

export type SubmitPresensiResult = {
  presensiId: number;
  waktuCheckin: string;
  status: PresensiStatus;
  metode: PresensiMetode;
  keterangan: string | null;
  deviceToken: string | null;
  kegiatanSesiId?: number | null;
  kegiatanSesi?: {
    id: number;
    nama: string;
    urutan: number;
    mulaiAt: string;
    selesaiAt: string;
  } | null;
  kegiatan: {
    id: number;
    nama: string;
    tanggalMulai: string;
    tanggalSelesai: string;
    jamMulai: string;
    jamSelesai: string;
    lokasi: string;
  };
  mudamudi: {
    id: number;
    nama: string;
    kelas: string;
    desa: string;
    kelompok: string;
    asalPeserta: AsalPeserta;
    jenisKelamin: string | null;
  };
};

export type MonitoringPeserta = {
  presensi_id: number | null;
  mudamudi_id: number;
  kegiatan_sesi_id: number | null;
  nama: string;
  kategori: KategoriKegiatan;
  sie: string | null;
  asal_peserta: AsalPeserta;
  desa: string;
  kelompok: string;
  kelas: string;
  jenjang?: string | null;
  jenis_kelamin: string | null;
  waktu_checkin: string | null;
  status: PresensiStatus | null;
  metode: PresensiMetode | null;
  keterangan: string | null;
};

export type MonitoringPresensi = {
  kegiatan: {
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
    sesi?: KegiatanSesi[];
  };
  kegiatanSesiId?: number | null;
  kegiatanSesi?: KegiatanSesi | null;
  totalPeserta: number;
  totalHadir: number;
  totalTerlambat: number;
  totalIzin: number;
  totalSakit: number;
  totalAlpa: number;
  totalBelumHadir: number;
  peserta: MonitoringPeserta[];
};

export type UpdatePresensiStatusInput = {
  presensiId: number | null;
  kegiatanId: number;
  mudamudiId: number;
  kegiatanSesiId?: number | null;
  status: PresensiStatus;
  keterangan?: string | null;
};

export type RekapitulasiMudaMudi = {
  id: number;
  nama: string;
  asal_peserta: AsalPeserta;
  desa: string;
  kelompok: string;
  kelas: string;
  jenjang?: string | null;
  jenis_kelamin: string | null;
};

export type RekapitulasiStatus = PresensiStatus | "tidak_berlaku";

export type RekapitulasiKegiatan = {
  id: number;
  nama: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  jam_mulai: string;
  jam_selesai: string;
  lokasi: string;
  asal_peserta: AsalPeserta[] | null;
  desa: string[] | null;
  kelompok: string[] | null;
  kelas: string[] | null;
  jenjang?: string[] | null;
  jenis_kelamin: string | null;
  sesi?: KegiatanSesi[];
};

export type RekapitulasiKehadiran = {
  kegiatan_id: number;
  mudamudi_id: number;
  kegiatan_sesi_id?: number | null;
  kategori: KategoriKegiatan | null;
  sie: string | null;
  status: RekapitulasiStatus;
  metode: PresensiMetode | null;
  waktu_checkin: string | null;
  keterangan: string | null;
};

export type RekapitulasiPresensi = {
  mudamudi: RekapitulasiMudaMudi[];
  kegiatan: RekapitulasiKegiatan[];
  kehadiran: RekapitulasiKehadiran[];
};

export type DeviceCheckResult =
  | {
      status: "known";
      mudamudi: {
        id: number;
        nama: string;
      };
    }
  | {
      status: "unknown";
    };

export type IdentityVerificationResult =
  | {
      success: true;
      mudamudi: {
        id: number;
        nama: string;
      };
      deviceToken: string;
    }
  | {
      success: false;
      error: string;
    };
