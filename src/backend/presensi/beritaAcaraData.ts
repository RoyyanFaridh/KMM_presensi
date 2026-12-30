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
  perPondok: RekapKelompok[];
  perMT: RekapKelompok;
  perPanitia: RekapKelompok[];
  total: RekapTotal;
  totalPanitia: RekapTotal;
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

  for (const peserta of anggota) {
    const putra = isPutra(peserta.jenis_kelamin);
    const putri = isPutri(peserta.jenis_kelamin);

    if (putra) wajibPutra++;
    if (putri) wajibPutri++;

    const status = String(peserta.status ?? "")
      .trim()
      .toLowerCase();

    if (status === "hadir" || status === "terlambat") {
      if (putra) hadirPutra++;
      if (putri) hadirPutri++;
    } else if (status === "izin") {
      if (putra) izinPutra++;
      if (putri) izinPutri++;
    }
  }

  const totalHadir = hadirPutra + hadirPutri;
  const totalIzin = izinPutra + izinPutri;
  const totalWajib = wajibPutra + wajibPutri;

  const persentase = hitungPersentase(totalHadir, totalIzin, totalWajib);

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

function bandingkanNama(a: string, b: string): number {
  return a.localeCompare(b, "id", {
    numeric: true,
    sensitivity: "base",
  });
}

function normalisasiNilai(value: string | null | undefined): string {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

function isKelasMT(kelas: string | null | undefined): boolean {
  return normalisasiNilai(kelas) === "mt";
}

function isKelasPondok(
  kelas: string | null | undefined,
  target: "pelajar" | "santri",
): boolean {
  return normalisasiNilai(kelas) === target;
}

function buatRekapDesa(
  namaDesa: string,
  anggotaDesa: MonitoringPeserta[],
): RekapDesa {
  const kelompokGroups = new Map<string, MonitoringPeserta[]>();

  for (const peserta of anggotaDesa) {
    const namaKelompok = peserta.kelompok?.trim() || "-";
    const existing = kelompokGroups.get(namaKelompok) ?? [];

    existing.push(peserta);
    kelompokGroups.set(namaKelompok, existing);
  }

  const sortedKelompokNames = Array.from(kelompokGroups.keys()).sort(
    bandingkanNama,
  );

  const perKelompok = sortedKelompokNames.map((namaKelompok) =>
    buatRekapKelompok(namaKelompok, kelompokGroups.get(namaKelompok) ?? []),
  );

  const rekap = jumlahkanRekap(perKelompok);

  return {
    desa: namaDesa,
    perKelompok,
    ...rekap,
  };
}

function buatRekapPanitia(
  pesertaPanitia: MonitoringPeserta[],
): RekapKelompok[] {
  const sieGroups = new Map<string, MonitoringPeserta[]>();

  for (const panitia of pesertaPanitia) {
    const namaSie = panitia.sie?.trim() || "Tanpa Sie";
    const existing = sieGroups.get(namaSie) ?? [];

    existing.push(panitia);
    sieGroups.set(namaSie, existing);
  }

  return Array.from(sieGroups.entries())
    .sort(([a], [b]) => bandingkanNama(a, b))
    .map(([namaSie, anggota]) => buatRekapKelompok(namaSie, anggota));
}

export function hitungRekapitulasiBeritaAcara(
  pesertaList: MonitoringPeserta[],
): RekapitulasiBeritaAcara {
  const pesertaUmum: MonitoringPeserta[] = [];
  const pesertaMT: MonitoringPeserta[] = [];
  const pesertaPelajar: MonitoringPeserta[] = [];
  const pesertaSantri: MonitoringPeserta[] = [];
  const pesertaPanitia: MonitoringPeserta[] = [];

  for (const peserta of pesertaList) {
    // Panitia selalu dipisahkan, tidak bergantung pada asal peserta.
    if (peserta.kategori === "panitia") {
      pesertaPanitia.push(peserta);
      continue;
    }

    // Hanya kategori peserta yang diproses pada bagian berikutnya.
    if (peserta.kategori !== "peserta") {
      continue;
    }

    // Status tidak berlaku tidak masuk rekap.
    if (normalisasiNilai(peserta.status) === "tidak_berlaku") {
      continue;
    }

    const asalPeserta = normalisasiNilai(peserta.asal_peserta);

    if (asalPeserta === "pondok") {
      if (isKelasPondok(peserta.kelas, "pelajar")) {
        pesertaPelajar.push(peserta);
      } else if (isKelasPondok(peserta.kelas, "santri")) {
        pesertaSantri.push(peserta);
      }

      continue;
    }

    if (asalPeserta !== "umum") {
      // Asal yang tidak dikenali tidak dimasukkan ke kategori lain.
      continue;
    }

    if (isKelasMT(peserta.kelas)) {
      pesertaMT.push(peserta);
      continue;
    }

    pesertaUmum.push(peserta);
  }

  // Rekap Umum berdasarkan desa dan kelompok.
  const desaGroups = new Map<string, MonitoringPeserta[]>();

  for (const peserta of pesertaUmum) {
    const namaDesa = peserta.desa?.trim() || "-";
    const existing = desaGroups.get(namaDesa) ?? [];

    existing.push(peserta);
    desaGroups.set(namaDesa, existing);
  }

  const sortedDesaNames = Array.from(desaGroups.keys()).sort(bandingkanNama);

  const perDesa = sortedDesaNames.map((namaDesa) =>
    buatRekapDesa(namaDesa, desaGroups.get(namaDesa) ?? []),
  );

  const perPondok: RekapKelompok[] = [
    buatRekapKelompok("Pelajar", pesertaPelajar),
    buatRekapKelompok("Santri", pesertaSantri),
  ];

  const perMT = buatRekapKelompok("MT", pesertaMT);
  const perPanitia = buatRekapPanitia(pesertaPanitia);

  // Total peserta tidak mencakup panitia.
  const total = jumlahkanRekap([...perDesa, ...perPondok, perMT]);

  // Total panitia dihitung secara terpisah.
  const totalPanitia = jumlahkanRekap(perPanitia);

  return {
    perDesa,
    perPondok,
    perMT,
    perPanitia,
    total,
    totalPanitia,
  };
}
