export function formatJam(jam: string) {
  return jam.slice(0, 5);
}

export function formatTanggal(tanggal: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "full",
  }).format(new Date(`${tanggal}T00:00:00+07:00`));
}

export function formatTanggalSingkat(tanggal: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(tanggal));
}

export function formatWaktuCheckin(waktu: string) {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(waktu));
}

function getKegiatanTimestamp(tanggal: string, jam: string): number {
  if (!tanggal || !jam) return NaN;

  return new Date(`${tanggal}T${jam.slice(0, 5)}:00+07:00`).getTime();
}

export function getKegiatanStatus(
  tanggalMulai: string,
  tanggalSelesai: string,
  jamMulai: string,
  jamSelesai: string,
  now: number = Date.now(),
): "akan_berlangsung" | "sedang_berlangsung" | "selesai" {
  const start = getKegiatanTimestamp(tanggalMulai, jamMulai);
  const end = getKegiatanTimestamp(tanggalSelesai, jamSelesai);

  // Jadwal tidak valid: jangan dianggap sedang berlangsung.
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return "akan_berlangsung";
  }

  if (now < start) {
    return "akan_berlangsung";
  }

  if (now >= end) {
    return "selesai";
  }

  return "sedang_berlangsung";
}
