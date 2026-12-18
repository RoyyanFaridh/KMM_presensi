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
  desa: string;
  kelompok: string;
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

  // Validasi desa
  const matchesDesa =
    !kegiatan.desa ||
    kegiatan.desa.length === 0 ||
    kegiatan.desa.includes(mudamudi.desa);

  if (!matchesDesa) {
    reasons.push("desa");
  }

  // Validasi kelompok
  const matchesKelompok =
    !kegiatan.kelompok ||
    kegiatan.kelompok.length === 0 ||
    kegiatan.kelompok.includes(mudamudi.kelompok);

  if (!matchesKelompok) {
    reasons.push("kelompok");
  }

  // Validasi asal peserta
  const matchesAsalPeserta =
    !kegiatan.asal_peserta ||
    kegiatan.asal_peserta.length === 0 ||
    kegiatan.asal_peserta.includes(mudamudi.asal_peserta);

  if (!matchesAsalPeserta) {
    reasons.push("asal_peserta");
  }

  // Validasi kelas
  const matchesKelas =
    !kegiatan.kelas ||
    kegiatan.kelas.length === 0 ||
    kegiatan.kelas.includes(mudamudi.kelas) ||
    (kegiatan.kelas.includes("Caberawit") &&
      (mudamudi.kelas === "Caberawit A" || mudamudi.kelas === "Caberawit B"));

  if (!matchesKelas) {
    reasons.push("kelas");
  }

  // Validasi jenjang
  const matchesJenjang =
    !kegiatan.jenjang ||
    kegiatan.jenjang.length === 0 ||
    (Boolean(mudamudi.jenjang) && kegiatan.jenjang.includes(mudamudi.jenjang!));

  if (!matchesJenjang) {
    reasons.push("jenjang");
  }

  // Validasi jenis kelamin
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
