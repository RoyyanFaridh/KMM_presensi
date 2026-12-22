import type { AsalPeserta } from "../mudamudi/types";

export type KegiatanTarget = {
  desa: string[] | null;
  kelompok: string[] | null;
  asal_peserta: AsalPeserta[] | null;
  kelas: string[] | null;
  jenjang?: string[] | null;
  jenis_kelamin: string | null;
};

export type MudamudiTarget = {
  desa: string | null;
  kelompok: string | null;
  asal_peserta: AsalPeserta;
  kelas: string;
  jenjang?: string | null;
  jenis_kelamin: string | null;
};

export type TargetFailureReason =
  | "desa"
  | "kelompok"
  | "asal_peserta"
  | "kelas"
  | "jenjang"
  | "jenis_kelamin";

export function getTargetMismatchReasons(
  kegiatan: KegiatanTarget,
  mudamudi: MudamudiTarget,
): TargetFailureReason[] {
  const reasons: TargetFailureReason[] = [];

  const isUmum = mudamudi.asal_peserta === "Umum";

  // 1. Desa, kelompok, dan jenjang hanya berlaku untuk peserta Umum.
  if (isUmum) {
    const matchesDesa =
      !kegiatan.desa ||
      kegiatan.desa.length === 0 ||
      (mudamudi.desa !== null && kegiatan.desa.includes(mudamudi.desa));

    if (!matchesDesa) {
      reasons.push("desa");
    }

    const matchesKelompok =
      !kegiatan.kelompok ||
      kegiatan.kelompok.length === 0 ||
      (mudamudi.kelompok !== null &&
        kegiatan.kelompok.includes(mudamudi.kelompok));

    if (!matchesKelompok) {
      reasons.push("kelompok");
    }

    const matchesJenjang =
      !kegiatan.jenjang ||
      kegiatan.jenjang.length === 0 ||
      (mudamudi.jenjang != null && kegiatan.jenjang.includes(mudamudi.jenjang));

    if (!matchesJenjang) {
      reasons.push("jenjang");
    }
  }

  // 2. Asal peserta berlaku untuk Umum maupun Pondok.
  const matchesAsalPeserta =
    !kegiatan.asal_peserta ||
    kegiatan.asal_peserta.length === 0 ||
    kegiatan.asal_peserta.includes(mudamudi.asal_peserta);

  if (!matchesAsalPeserta) {
    reasons.push("asal_peserta");
  }

  // 3. Kelas berlaku untuk Umum maupun Pondok.
  // Caberawit mencakup Caberawit A dan Caberawit B.
  const isCaberawit =
    kegiatan.kelas?.includes("Caberawit") &&
    (mudamudi.kelas === "Caberawit A" || mudamudi.kelas === "Caberawit B");

  const matchesKelas =
    !kegiatan.kelas ||
    kegiatan.kelas.length === 0 ||
    kegiatan.kelas.includes(mudamudi.kelas) ||
    isCaberawit;

  if (!matchesKelas) {
    reasons.push("kelas");
  }

  // 4. Jenis kelamin berlaku untuk Umum maupun Pondok.
  // null berarti semua jenis kelamin.
  const matchesJenisKelamin =
    !kegiatan.jenis_kelamin ||
    kegiatan.jenis_kelamin === mudamudi.jenis_kelamin;

  if (!matchesJenisKelamin) {
    reasons.push("jenis_kelamin");
  }

  return reasons;
}

export function isMudamudiTargeted(
  kegiatan: KegiatanTarget,
  mudamudi: MudamudiTarget,
): boolean {
  return getTargetMismatchReasons(kegiatan, mudamudi).length === 0;
}
