import type { FailureMeta, FailureType, SuccessStatus, Tone } from "../types";

export const QR_REGION_ID = "sikema-mudamudi-qr-reader";

// Optimasi kecepatan scan
export const SCAN_COOLDOWN = 2500;
export const RESULT_DISPLAY_DURATION = 2000;
export const FAILURE_DISPLAY_DURATION = 2000;

// Ukuran area scan
export const MOBILE_QRBOX_SIZE = 200;
export const DESKTOP_QRBOX_SIZE = 240;

// Frekuensi pemeriksaan QR per detik
export const FPS = 15;

export const MUDA_MUDI_QR_PREFIX = [
  "SIKEMA:MUDA_MUDI:",
  "KMM_PANDAK:MUDA_MUDI:",
  "SIKEMA:JAMAAH:",
  "KMM_PANDAK:JAMAAH:",
] as const;

export const CARD_CLASS =
  "rounded-xl border border-gray-200 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.04)]";

export const TONES: Record<
  Tone,
  { bar: string; iconBg: string; icon: string; label: string }
> = {
  emerald: {
    bar: "bg-emerald-500",
    iconBg: "bg-emerald-50",
    icon: "text-emerald-600",
    label: "text-emerald-600",
  },
  amber: {
    bar: "bg-amber-400",
    iconBg: "bg-amber-50",
    icon: "text-amber-600",
    label: "text-amber-600",
  },
  rose: {
    bar: "bg-rose-400",
    iconBg: "bg-rose-50",
    icon: "text-rose-600",
    label: "text-rose-600",
  },
};

export const FAILURE_META: Record<FailureType, FailureMeta> = {
  already_present: {
    title: "Sudah presensi",
    hint: "Generus ini sudah tercatat pada kegiatan ini. Tidak perlu scan ulang.",
    tone: "amber",
  },
  kegiatan_inactive: {
    title: "Di luar jam presensi",
    hint: "Presensi hanya bisa dicatat saat jendela presensi kegiatan sedang aktif. Cek jadwal kegiatan di bawah.",
    tone: "amber",
  },
  not_target: {
    title: "Bukan sasaran kegiatan",
    hint: "Generus ini tidak termasuk peserta yang ditetapkan untuk kegiatan ini. Cek desa peserta dan sasaran kegiatan di bawah.",
    tone: "amber",
  },
  invalid_qr: {
    title: "QR tidak valid",
    hint: "QR rusak atau bukan QR Generus valid. Minta peserta menampilkan QR personalnya lagi.",
    tone: "rose",
  },
  mudamudi_not_found: {
    title: "Generus tidak ditemukan",
    hint: "QR terbaca, tetapi datanya tidak ada di sistem. QR mungkin sudah lama atau data anggota sudah dihapus. Cek di menu Generus.",
    tone: "rose",
  },
  kegiatan_not_found: {
    title: "Kegiatan tidak ditemukan",
    hint: "Kegiatan ini mungkin sudah dihapus. Kembali ke daftar kegiatan dan pilih ulang.",
    tone: "rose",
  },
  database_error: {
    title: "Terjadi kesalahan",
    hint: "Ada gangguan saat menyimpan presensi. Coba scan ulang. Kalau berulang, hubungi admin.",
    tone: "rose",
  },
  not_authorized: {
    title: "Tidak memiliki akses",
    hint: "Akun ini tidak memiliki izin untuk melakukan presensi pada kegiatan tersebut.",
    tone: "rose",
  },
};

export const FAILURE_FALLBACK: FailureMeta = {
  title: "Presensi tidak diproses",
  hint: "Presensi tidak tercatat. Coba scan ulang atau hubungi admin kalau berulang.",
  tone: "amber",
};

export const STATUS_META: Record<
  SuccessStatus,
  { label: string; chip: string }
> = {
  hadir: { label: "Hadir", chip: "bg-teal-50 text-teal-700" },
  terlambat: { label: "Terlambat", chip: "bg-amber-50 text-amber-700" },
  izin: { label: "Izin", chip: "bg-blue-50 text-blue-700" },
  sakit: { label: "Sakit", chip: "bg-violet-50 text-violet-700" },
  alpa: { label: "Alpa", chip: "bg-rose-50 text-rose-700" },
};
