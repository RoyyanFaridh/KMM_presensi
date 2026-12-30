"use client";

import { useMemo, useState } from "react";

import {
  Card,
  CardBody,
  Badge,
  ModalWrapper,
  IconButton,
  CloseIcon,
  MaleIcon,
  FemaleIcon,
} from "../../common";

type PesertaSummary = {
  status: string | null;
  jenis_kelamin: string | null;
  jenjang?: string | null;
  kategori?: "peserta" | "panitia" | null;
};

type Props = {
  totalPeserta: number;
  totalHadir: number;
  totalTerlambat: number;
  totalIzin: number;
  totalSakit: number;
  totalAlpa: number;
  totalBelumHadir: number;
  peserta: PesertaSummary[];
  jenjangSasaran: string[] | null;
};

type StatusKey =
  | "hadir"
  | "terlambat"
  | "izin"
  | "sakit"
  | "alpa"
  | "belum_hadir";

type StatusCardConfig = {
  key: StatusKey;
  label: string;
  color: string;
  progress: string;
  badge: "success" | "warning" | "info" | "danger" | "neutral";
};

function formatNumber(value: number) {
  return Math.max(0, value).toLocaleString("id-ID");
}

function formatPercentage(value: number) {
  return `${value.toLocaleString("id-ID", {
    maximumFractionDigits: 1,
  })}%`;
}

function getPercentage(value: number, total: number) {
  return total > 0 ? (value / total) * 100 : 0;
}

function normalizeText(value: string | null | undefined) {
  return String(value ?? "")
    .trim()
    .toLocaleLowerCase("id");
}

function getStatusKey(status: string | null): StatusKey {
  switch (normalizeText(status)) {
    case "hadir":
      return "hadir";
    case "terlambat":
      return "terlambat";
    case "izin":
      return "izin";
    case "sakit":
      return "sakit";
    case "alpa":
      return "alpa";
    case "belum hadir":
    case "belum_hadir":
      return "belum_hadir";
    default:
      return "belum_hadir";
  }
}

function getKategori(item: PesertaSummary): "peserta" | "panitia" {
  return item.kategori === "panitia" ? "panitia" : "peserta";
}

function getJenjang(item: PesertaSummary) {
  return item.jenjang?.trim() || "Tanpa Jenjang";
}

const STATUS_CONFIG: StatusCardConfig[] = [
  {
    key: "hadir",
    label: "Hadir",
    color: "text-primary-green",
    progress: "bg-primary-green",
    badge: "success",
  },
  {
    key: "terlambat",
    label: "Terlambat",
    color: "text-amber-700",
    progress: "bg-amber-500",
    badge: "warning",
  },
  {
    key: "izin",
    label: "Izin",
    color: "text-blue-700",
    progress: "bg-blue-500",
    badge: "info",
  },
  {
    key: "sakit",
    label: "Sakit",
    color: "text-purple-700",
    progress: "bg-purple-500",
    badge: "info",
  },
  {
    key: "alpa",
    label: "Alpa",
    color: "text-red-700",
    progress: "bg-red-500",
    badge: "danger",
  },
  {
    key: "belum_hadir",
    label: "Belum Hadir",
    color: "text-secondary-text",
    progress: "bg-gray-400",
    badge: "neutral",
  },
];

function getJenjangList(
  peserta: PesertaSummary[],
  jenjangSasaran: string[] | null,
) {
  const jenjangSet = new Set<string>();

  for (const item of peserta) {
    jenjangSet.add(getJenjang(item));
  }

  if (jenjangSasaran) {
    for (const jenjang of jenjangSasaran) {
      if (jenjang?.trim()) {
        jenjangSet.add(jenjang.trim());
      }
    }
  }

  return Array.from(jenjangSet).sort((a, b) => {
    if (a === "Tanpa Jenjang") return 1;
    if (b === "Tanpa Jenjang") return -1;
    return a.localeCompare(b, "id");
  });
}

function BreakdownRow({
  label,
  value,
  total,
  color,
}: {
  label: string;
  value: number;
  total: number;
  color: string;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_2.5rem_2.75rem] items-center gap-2 py-2">
      <span className="min-w-0 truncate text-ui-xs text-secondary-text">
        {label}
      </span>

      <span
        className={`text-right text-ui-xs font-semibold tabular-nums ${color}`}
      >
        {formatNumber(value)}
      </span>

      <span className="text-right text-ui-xs tabular-nums text-secondary-text">
        {formatPercentage(getPercentage(value, total))}
      </span>
    </div>
  );
}

function StatusCard({
  config,
  totalPeserta,
  totalStatus,
  onClick,
}: {
  config: StatusCardConfig;
  totalPeserta: number;
  totalStatus: number;
  onClick: () => void;
}) {
  const percentage = getPercentage(totalStatus, totalPeserta);

  return (
    <Card className="transition-colors hover:border-primary-green/50">
      <CardBody className="p-2.5 sm:p-3">
        <button
          type="button"
          onClick={onClick}
          aria-label={`Lihat rincian ${config.label}`}
          className="w-full rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
        >
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex min-w-0 items-center gap-1.5">
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${config.progress}`}
                aria-hidden="true"
              />
              <span className="truncate text-ui-xs font-semibold text-primary-text sm:text-ui-sm">
                {config.label}
              </span>
            </div>

            <span className="shrink-0 text-ui-xs text-secondary-text">
              Detail
            </span>
          </div>

          <div className="mt-2 flex items-center justify-between gap-1.5">
            <span
              className={`text-xl font-bold leading-none tabular-nums sm:text-2xl ${config.color}`}
            >
              {formatNumber(totalStatus)}
            </span>

            <Badge variant={config.badge} size="sm">
              {formatPercentage(percentage)}
            </Badge>
          </div>
        </button>
      </CardBody>
    </Card>
  );
}

function StatusDetailModal({
  config,
  peserta,
  totalPeserta,
  totalStatus,
  jenjangList,
  onClose,
}: {
  config: StatusCardConfig;
  peserta: PesertaSummary[];
  totalPeserta: number;
  totalStatus: number;
  jenjangList: string[];
  onClose: () => void;
}) {
  const pesertaStatus = peserta.filter(
    (item) => getStatusKey(item.status) === config.key,
  );

  const totalLakiLaki = pesertaStatus.filter(
    (item) => normalizeText(item.jenis_kelamin) === "laki-laki",
  ).length;

  const totalPerempuan = pesertaStatus.filter(
    (item) => normalizeText(item.jenis_kelamin) === "perempuan",
  ).length;

  const totalPesertaStatus = pesertaStatus.filter(
    (item) => getKategori(item) === "peserta",
  ).length;

  const totalPanitiaStatus = pesertaStatus.filter(
    (item) => getKategori(item) === "panitia",
  ).length;

  const jenjangCounts = jenjangList.map((jenjang) => ({
    jenjang,
    jumlah: pesertaStatus.filter((item) => getJenjang(item) === jenjang).length,
  }));

  const percentage = getPercentage(totalStatus, totalPeserta);

  return (
    <ModalWrapper
      onClose={onClose}
      size="sm"
      ariaLabel={`Rincian status ${config.label}`}
    >
      <div className="max-h-[min(78dvh,36rem)] overflow-y-auto px-4 py-4 sm:px-5 sm:py-5">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-start gap-2.5">
              <span
                className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${config.progress}`}
                aria-hidden="true"
              />

              <div className="min-w-0">
                <h3 className="text-ui-base font-semibold leading-5 text-primary-text">
                  Rincian {config.label}
                </h3>
                <p className="mt-0.5 text-ui-xs leading-4 text-secondary-text">
                  Distribusi kehadiran berdasarkan kategori anggota.
                </p>
              </div>
            </div>

            <IconButton
              label="Tutup"
              variant="ghost"
              size="sm"
              onClick={onClose}
            >
              <CloseIcon className="h-4 w-4" />
            </IconButton>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-border-green/60 bg-light-green px-3.5 py-3">
            <div>
              <p className="text-ui-xs font-medium text-secondary-text">
                Total {config.label}
              </p>
              <p
                className={`mt-1 text-2xl font-bold leading-none tabular-nums ${config.color}`}
              >
                {formatNumber(totalStatus)}
              </p>
            </div>

            <Badge variant={config.badge} size="sm">
              {formatPercentage(percentage)}
            </Badge>
          </div>

          <section className="space-y-2">
            <h4 className="text-ui-sm font-semibold text-primary-text">
              Kategori Anggota
            </h4>

            <div className="overflow-hidden rounded-lg border border-border-green px-3">
              <BreakdownRow
                label="Peserta"
                value={totalPesertaStatus}
                total={totalStatus}
                color="text-primary-green"
              />

              <div className="border-t border-border-green" />

              <BreakdownRow
                label="Panitia"
                value={totalPanitiaStatus}
                total={totalStatus}
                color="text-amber-700"
              />
            </div>
          </section>

          <section className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-light-green">
                <MaleIcon className="h-3.5 w-3.5 text-primary-green" />
              </div>

              <h4 className="text-ui-sm font-semibold text-primary-text">
                Jenis Kelamin
              </h4>
            </div>

            <div className="overflow-hidden rounded-lg border border-border-green px-3">
              <BreakdownRow
                label="Laki-laki"
                value={totalLakiLaki}
                total={totalStatus}
                color="text-blue-700"
              />

              <div className="border-t border-border-green" />

              <BreakdownRow
                label="Perempuan"
                value={totalPerempuan}
                total={totalStatus}
                color="text-pink-600"
              />
            </div>
          </section>

          <section className="space-y-2">
            <h4 className="text-ui-sm font-semibold text-primary-text">
              Jenjang
            </h4>

            <div className="max-h-48 overflow-y-auto rounded-lg border border-border-green px-3">
              {jenjangCounts.length > 0 ? (
                jenjangCounts.map((item, index) => (
                  <div key={item.jenjang}>
                    {index > 0 && (
                      <div className="border-t border-border-green" />
                    )}

                    <BreakdownRow
                      label={item.jenjang}
                      value={item.jumlah}
                      total={totalStatus}
                      color={config.color}
                    />
                  </div>
                ))
              ) : (
                <p className="py-3 text-ui-xs text-secondary-text">
                  Tidak ada data jenjang.
                </p>
              )}
            </div>
          </section>
        </div>
      </div>
    </ModalWrapper>
  );
}

export default function MonitoringSummary({
  totalPeserta,
  totalHadir,
  totalTerlambat,
  totalIzin,
  totalSakit,
  totalAlpa,
  totalBelumHadir,
  peserta,
  jenjangSasaran,
}: Props) {
  const [selectedStatus, setSelectedStatus] = useState<StatusKey | null>(null);

  const safeTotal = Math.max(0, totalPeserta);

  const summary = useMemo(() => {
    const totalLakiLaki = peserta.filter(
      (item) => normalizeText(item.jenis_kelamin) === "laki-laki",
    ).length;

    const totalPerempuan = peserta.filter(
      (item) => normalizeText(item.jenis_kelamin) === "perempuan",
    ).length;

    const totalPesertaKategori = peserta.filter(
      (item) => getKategori(item) === "peserta",
    ).length;

    const totalPanitiaKategori = peserta.filter(
      (item) => getKategori(item) === "panitia",
    ).length;

    return {
      totalLakiLaki,
      totalPerempuan,
      totalPesertaKategori,
      totalPanitiaKategori,
    };
  }, [peserta]);

  const jenjangList = useMemo(
    () => getJenjangList(peserta, jenjangSasaran),
    [peserta, jenjangSasaran],
  );

  const statusTotals: Record<StatusKey, number> = {
    hadir: totalHadir,
    terlambat: totalTerlambat,
    izin: totalIzin,
    sakit: totalSakit,
    alpa: totalAlpa,
    belum_hadir: totalBelumHadir,
  };

  const selectedConfig = STATUS_CONFIG.find(
    (config) => config.key === selectedStatus,
  );

  return (
    <section aria-label="Ringkasan presensi" className="min-w-0 space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        <Card className="col-span-2 border-primary-green/20 bg-light-green sm:col-span-1 sm:row-span-2">
          <CardBody className="flex h-full min-h-20 flex-col justify-center p-3 sm:min-h-0 sm:p-4">
            <p className="text-ui-xs font-semibold text-primary-green sm:text-ui-sm">
              Total Terdata
            </p>

            <p className="mt-2 text-2xl font-bold leading-none tabular-nums text-primary-green sm:text-3xl">
              {formatNumber(safeTotal)}
            </p>

            <p className="mt-1 text-ui-xs text-primary-green/80">
              Peserta dan panitia
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="flex h-full min-h-20 flex-col justify-center p-2.5 sm:p-3">
            <p className="text-ui-xs font-medium text-secondary-text">
              Peserta
            </p>

            <p className="mt-1.5 text-xl font-bold leading-none tabular-nums text-primary-text sm:text-2xl">
              {formatNumber(summary.totalPesertaKategori)}
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="flex h-full min-h-20 flex-col justify-center p-2.5 sm:p-3">
            <div className="flex items-center gap-1">
              <MaleIcon className="h-3.5 w-3.5 shrink-0 text-blue-700" />
              <p className="truncate text-ui-xs font-medium text-secondary-text">
                Laki-laki
              </p>
            </div>

            <p className="mt-1.5 text-xl font-bold leading-none tabular-nums text-blue-700 sm:text-2xl">
              {formatNumber(summary.totalLakiLaki)}
            </p>

            <p className="mt-1 text-ui-xs text-secondary-text">
              {formatPercentage(
                getPercentage(summary.totalLakiLaki, safeTotal),
              )}
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="flex h-full min-h-20 flex-col justify-center p-2.5 sm:p-3">
            <p className="text-ui-xs font-medium text-secondary-text">
              Panitia
            </p>

            <p className="mt-1.5 text-xl font-bold leading-none tabular-nums text-primary-text sm:text-2xl">
              {formatNumber(summary.totalPanitiaKategori)}
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="flex h-full min-h-20 flex-col justify-center p-2.5 sm:p-3">
            <div className="flex items-center gap-1">
              <FemaleIcon className="h-3.5 w-3.5 shrink-0 text-pink-600" />
              <p className="truncate text-ui-xs font-medium text-secondary-text">
                Perempuan
              </p>
            </div>

            <p className="mt-1.5 text-xl font-bold leading-none tabular-nums text-pink-600 sm:text-2xl">
              {formatNumber(summary.totalPerempuan)}
            </p>

            <p className="mt-1 text-ui-xs text-secondary-text">
              {formatPercentage(
                getPercentage(summary.totalPerempuan, safeTotal),
              )}
            </p>
          </CardBody>
        </Card>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-ui-base font-semibold text-primary-text">
              Distribusi Presensi
            </h3>
            <p className="text-ui-xs text-secondary-text">
              Klik status untuk melihat rincian.
            </p>
          </div>

          <Badge variant="neutral" size="sm">
            6 Status
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {STATUS_CONFIG.map((config) => (
            <StatusCard
              key={config.key}
              config={config}
              totalPeserta={safeTotal}
              totalStatus={Math.max(0, statusTotals[config.key])}
              onClick={() => setSelectedStatus(config.key)}
            />
          ))}
        </div>
      </div>

      {selectedConfig && (
        <StatusDetailModal
          config={selectedConfig}
          peserta={peserta}
          totalPeserta={safeTotal}
          totalStatus={Math.max(0, statusTotals[selectedConfig.key])}
          jenjangList={jenjangList}
          onClose={() => setSelectedStatus(null)}
        />
      )}
    </section>
  );
}
