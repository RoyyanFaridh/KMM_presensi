export type KegiatanTarget = {
  desa: string[] | null;
  kelompok: string[] | null;
  kelas: string[] | null;
  jenjang?: string[] | null;
  jenis_kelamin: string | null;
};

export type MudamudiTarget = {
  desa: string;
  kelompok: string;
  kelas: string;
  jenjang?: string | null;
  jenis_kelamin: string | null;
};

export type TargetFailureReason =
  | "desa"
  | "kelompok"
  | "kelas"
  | "jenjang"
  | "jenis_kelamin";

export function getTargetMismatchReasons(
  kegiatan: KegiatanTarget,
  mudamudi: MudamudiTarget,
): TargetFailureReason[] {
  const reasons: TargetFailureReason[] = [];

  const matchesDesa =
    !kegiatan.desa ||
    kegiatan.desa.length === 0 ||
    kegiatan.desa.includes(mudamudi.desa);
  if (!matchesDesa) reasons.push("desa");

  const matchesKelompok =
    !kegiatan.kelompok ||
    kegiatan.kelompok.length === 0 ||
    kegiatan.kelompok.includes(mudamudi.kelompok);
  if (!matchesKelompok) reasons.push("kelompok");

  const matchesKelas =
    !kegiatan.kelas ||
    kegiatan.kelas.length === 0 ||
    kegiatan.kelas.includes(mudamudi.kelas) ||
    (kegiatan.kelas.includes("Caberawit") &&
      (mudamudi.kelas === "Caberawit A" || mudamudi.kelas === "Caberawit B"));
  if (!matchesKelas) reasons.push("kelas");

  const matchesJenjang =
    !kegiatan.jenjang ||
    kegiatan.jenjang.length === 0 ||
    (Boolean(mudamudi.jenjang) && kegiatan.jenjang.includes(mudamudi.jenjang!));
  if (!matchesJenjang) reasons.push("jenjang");

  const matchesJenisKelamin =
    !kegiatan.jenis_kelamin ||
    kegiatan.jenis_kelamin === mudamudi.jenis_kelamin;
  if (!matchesJenisKelamin) reasons.push("jenis_kelamin");

  return reasons;
}

export function isMudamudiTargeted(
  kegiatan: KegiatanTarget,
  mudamudi: MudamudiTarget,
): boolean {
  return getTargetMismatchReasons(kegiatan, mudamudi).length === 0;
}
