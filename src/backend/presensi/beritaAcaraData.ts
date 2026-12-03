
import { MonitoringPeserta } from "./types";

export type RekapKelompok = {
  kelompok: string;
  hadirPutra: number;
  hadirPutri: number;
  totalHadir: number;
  izinPutra: number;
  izinPutri: number;
  totalIzin: number;
  wajibPutra: number;
  wajibPutri: number;
  totalWajib: number;
  persentase: number;
  persentaseText: string;
};

export type RekapDesa = {
  desa: string;
  perKelompok: RekapKelompok[];
  hadirPutra: number;
  hadirPutri: number;
  totalHadir: number;
  izinPutra: number;
  izinPutri: number;
  totalIzin: number;
  wajibPutra: number;
  wajibPutri: number;
  totalWajib: number;
  persentase: number;
  persentaseText: string;
};

export type RekapTotal = {
  hadirPutra: number;
  hadirPutri: number;
  totalHadir: number;
  izinPutra: number;
  izinPutri: number;
  totalIzin: number;
  wajibPutra: number;
  wajibPutri: number;
  totalWajib: number;
  persentase: number;
  persentaseText: string;
};

export type RekapitulasiBeritaAcara = {
  perDesa: RekapDesa[];
  total: RekapTotal;
};

export function isPutra(jk: string | null | undefined): boolean {
  if (!jk) return false;
  const lower = jk.trim().toLowerCase();
  return lower === "laki-laki" || lower === "l" || lower === "putra";
}

export function isPutri(jk: string | null | undefined): boolean {
  if (!jk) return false;
  const lower = jk.trim().toLowerCase();
  return lower === "perempuan" || lower === "p" || lower === "putri";
}

export function formatPersentaseIndonesia(nilai: number): string {
  if (!Number.isFinite(nilai) || nilai <= 0) {
    return "0%";
  }

  if (Math.abs(nilai - Math.round(nilai)) < 0.001) {
    return `${Math.round(nilai)}%`;
  }

  return `${nilai.toFixed(2).replace(".", ",")}%`;
}

function hitungPersentase(
  totalHadir: number,
  totalIzin: number,
  totalWajib: number,
): number {
  if (totalWajib <= 0) return 0;

  return ((totalHadir + totalIzin) / totalWajib) * 100;
}

function buatRekapKelompok(
  kelompok: string,
  anggota: MonitoringPeserta[],
): RekapKelompok {
  let hadirPutra = 0;
  let hadirPutri = 0;
  let izinPutra = 0;
  let izinPutri = 0;
  let wajibPutra = 0;
  let wajibPutri = 0;

  for (const p of anggota) {
    const putra = isPutra(p.jenis_kelamin);
    const putri = isPutri(p.jenis_kelamin);

    if (putra) wajibPutra++;
    if (putri) wajibPutri++;

    const st = String(p.status ?? "").trim().toLowerCase();

    if (st === "hadir" || st === "terlambat") {
      if (putra) hadirPutra++;
      if (putri) hadirPutri++;
    } else if (st === "izin") {
      if (putra) izinPutra++;
      if (putri) izinPutri++;
    }
  }

  const totalHadir = hadirPutra + hadirPutri;
  const totalIzin = izinPutra + izinPutri;
  const totalWajib = wajibPutra + wajibPutri;

  const persentase = hitungPersentase(
    totalHadir,
    totalIzin,
    totalWajib,
  );

  return {
    kelompok,
    hadirPutra,
    hadirPutri,
    totalHadir,
    izinPutra,
    izinPutri,
    totalIzin,
    wajibPutra,
    wajibPutri,
    totalWajib,
    persentase,
    persentaseText: formatPersentaseIndonesia(persentase),
  };
}

function jumlahkanRekap(
  daftar: {
    hadirPutra: number;
    hadirPutri: number;
    totalHadir: number;
    izinPutra: number;
    izinPutri: number;
    totalIzin: number;
    wajibPutra: number;
    wajibPutri: number;
    totalWajib: number;
  }[],
): RekapTotal {
  const hasil = daftar.reduce(
    (acc, item) => ({
      hadirPutra: acc.hadirPutra + item.hadirPutra,
      hadirPutri: acc.hadirPutri + item.hadirPutri,
      totalHadir: acc.totalHadir + item.totalHadir,
      izinPutra: acc.izinPutra + item.izinPutra,
      izinPutri: acc.izinPutri + item.izinPutri,
      totalIzin: acc.totalIzin + item.totalIzin,
      wajibPutra: acc.wajibPutra + item.wajibPutra,
      wajibPutri: acc.wajibPutri + item.wajibPutri,
      totalWajib: acc.totalWajib + item.totalWajib,
    }),
    {
      hadirPutra: 0,
      hadirPutri: 0,
      totalHadir: 0,
      izinPutra: 0,
      izinPutri: 0,
      totalIzin: 0,
      wajibPutra: 0,
      wajibPutri: 0,
      totalWajib: 0,
    },
  );

  const persentase = hitungPersentase(
    hasil.totalHadir,
    hasil.totalIzin,
    hasil.totalWajib,
  );

  return {
    ...hasil,
    persentase,
    persentaseText: formatPersentaseIndonesia(persentase),
  };
}

export function hitungRekapitulasiBeritaAcara(
  pesertaList: MonitoringPeserta[],
): RekapitulasiBeritaAcara {
  const validPeserta = pesertaList.filter((p) => {
    const st = String(p.status ?? "").trim().toLowerCase();
    return st !== "tidak_berlaku";
  });

  const groups = new Map<string, MonitoringPeserta[]>();

  for (const peserta of validPeserta) {
    const desaNama = peserta.desa?.trim() || "-";
    const existing = groups.get(desaNama) ?? [];
    existing.push(peserta);
    groups.set(desaNama, existing);
  }

  const sortedDesaNames = Array.from(groups.keys()).sort((a, b) =>
    a.localeCompare(b, "id", {
      numeric: true,
      sensitivity: "base",
    }),
  );

  const perDesa: RekapDesa[] = [];

  for (const namaDesa of sortedDesaNames) {
    const anggotaDesa = groups.get(namaDesa) ?? [];
    const kelompokGroups = new Map<string, MonitoringPeserta[]>();

    for (const peserta of anggotaDesa) {
      const namaKelompok = peserta.kelompok?.trim() || "-";
      const existing = kelompokGroups.get(namaKelompok) ?? [];
      existing.push(peserta);
      kelompokGroups.set(namaKelompok, existing);
    }

    const sortedKelompokNames = Array.from(kelompokGroups.keys()).sort(
      (a, b) =>
        a.localeCompare(b, "id", {
          numeric: true,
          sensitivity: "base",
        }),
    );

    const perKelompok = sortedKelompokNames.map((namaKelompok) =>
      buatRekapKelompok(
        namaKelompok,
        kelompokGroups.get(namaKelompok) ?? [],
      ),
    );

    const rekapDesa = jumlahkanRekap(perKelompok);

    perDesa.push({
      desa: namaDesa,
      perKelompok,
      ...rekapDesa,
    });
  }

  const total = jumlahkanRekap(perDesa);

  return {
    perDesa,
    total,
  };
}
