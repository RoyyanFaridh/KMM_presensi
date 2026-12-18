import type { AsalPeserta } from "../../../../backend/mudamudi/types";

export type Kegiatan = {
  id: number;
  nama: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  jam_mulai: string;
  jam_selesai: string;
  lokasi: string;
  desa?: string[] | null;
  asal_peserta?: AsalPeserta[] | null;
};

export type Mudamudi = {
  id: number;
  nama: string;
  desa: string;
  kelompok: string;
  kelas: string;
  jenis_kelamin: string | null;
  asal_peserta?: AsalPeserta;
  tahun_lahir: number | null;
};

export type TargetFailureReason =
  | "desa"
  | "kelompok"
  | "asal_peserta"
  | "kelas"
  | "jenjang"
  | "jenis_kelamin";

export type ScanResult =
  | {
      success: true;
      type: "success";
      message: string;
      presensiId: number;
      waktuCheckin: string;
      status: "hadir" | "terlambat" | "izin" | "sakit" | "alpa";
      metode: "qr" | "manual";
      kegiatan: Kegiatan;
      mudamudi: Mudamudi;
    }
  | {
      success: false;
      type:
        | "invalid_qr"
        | "mudamudi_not_found"
        | "kegiatan_not_found"
        | "kegiatan_inactive"
        | "already_present"
        | "not_target"
        | "database_error";
      message: string;
      failureReasons?: TargetFailureReason[];
      mudamudi?: Mudamudi;
      kegiatan?: Kegiatan;
    };

export type FailureType = Extract<ScanResult, { success: false }>["type"];
export type SuccessStatus = Extract<ScanResult, { success: true }>["status"];
export type Tone = "emerald" | "amber" | "rose";

export type FailureMeta = {
  title: string;
  hint: string;
  tone: Tone;
};

export type ScannerMode = "manual" | "alat";

export type CheckinScannerProps = {
  kegiatanId: number;
};
