export function formatTanggal(tanggal: string) {
  if (!tanggal) return "-";

  const [year, month, day] = tanggal.split("-");

  if (!year || !month || !day) {
    return tanggal;
  }

  return `${day}-${month}-${year}`;
}

export function formatJam(jam: string) {
  if (!jam) return "-";

  return jam.slice(0, 5);
}

export function formatRentangTanggal(
  tanggalMulai: string,
  tanggalSelesai: string,
) {
  if (!tanggalMulai && !tanggalSelesai) {
    return "-";
  }

  if (!tanggalMulai) {
    return formatTanggal(tanggalSelesai);
  }

  if (!tanggalSelesai || tanggalMulai === tanggalSelesai) {
    return formatTanggal(tanggalMulai);
  }

  return `${formatTanggal(tanggalMulai)} - ${formatTanggal(tanggalSelesai)}`;
}

export type KegiatanStatus =
  | "akan_berlangsung"
  | "sedang_berlangsung"
  | "selesai";

/**
 * Membuat timestamp berdasarkan tanggal dan jam WIB (UTC+7).
 */
function buildDateTime(tanggal: string, jam: string): number {
  if (!tanggal || !jam) {
    return NaN;
  }

  const normalizedJam = jam.slice(0, 5);

  // Validasi format tanggal.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
    return NaN;
  }

  // Validasi format jam.
  if (!/^\d{2}:\d{2}$/.test(normalizedJam)) {
    return NaN;
  }

  const timestamp = new Date(`${tanggal}T${normalizedJam}:00+07:00`).getTime();

  if (!Number.isFinite(timestamp)) {
    return NaN;
  }

  // Memastikan tanggal dan jam benar-benar valid.
  const parsed = new Date(timestamp);

  const expected = new Date(`${tanggal}T${normalizedJam}:00+07:00`);

  if (parsed.getTime() !== expected.getTime()) {
    return NaN;
  }

  return timestamp;
}

export function getKegiatanStatus(
  tanggalMulai: string,
  tanggalSelesai: string,
  jamMulai: string,
  jamSelesai: string,
  now: number = Date.now(),
): KegiatanStatus {
  const mulai = buildDateTime(tanggalMulai, jamMulai);

  const selesai = buildDateTime(tanggalSelesai, jamSelesai);

  // Jadwal tidak lengkap atau tidak valid.
  if (
    !Number.isFinite(mulai) ||
    !Number.isFinite(selesai) ||
    selesai <= mulai
  ) {
    return "akan_berlangsung";
  }

  // Scan dan status berlangsung dimulai 30 menit sebelum kegiatan.
  const bukaMulai = mulai - 30 * 60 * 1000;

  if (now < bukaMulai) {
    return "akan_berlangsung";
  }

  // Tepat pada waktu selesai, kegiatan sudah selesai.
  if (now >= selesai) {
    return "selesai";
  }

  return "sedang_berlangsung";
}

export function getKegiatanStatusLabel(status: KegiatanStatus): string {
  const labels: Record<KegiatanStatus, string> = {
    akan_berlangsung: "Akan berlangsung",
    sedang_berlangsung: "Sedang berlangsung",
    selesai: "Selesai",
  };

  return labels[status];
}
