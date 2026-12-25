import type { ReactNode } from "react";

import { getDashboardData } from "../../src/backend/admin/dashboard-actions";
import { formatRentangTanggal } from "../../src/backend/kegiatan/format";
import NestedBarChart from "./NestedBarChart";

import {
  PageContainer,
  PageHeader,
  JamaahIcon,
  CalendarIcon,
  PresensiIcon,
  ClockIcon,
  GroupsIcon,
} from "../../src/components/common";

function SummaryCard({
  label,
  value,
  description,
  variant,
  icon,
}: {
  label: string;
  value: number;
  description: string;
  variant: "orange" | "teal" | "blue" | "violet";
  icon: ReactNode;
}) {
  const styles = {
    orange: {
      dot: "bg-primary-green",
      box: "border-border-green bg-light-green text-primary-green",
    },
    teal: {
      dot: "bg-hover-green",
      box: "border-border-green bg-light-green text-hover-green",
    },
    blue: {
      dot: "bg-charcoal",
      box: "border-border-green bg-[#F0F4F1] text-primary-text",
    },
    violet: {
      dot: "bg-accent-green",
      box: "border-border-green bg-light-green text-primary-green",
    },
  };

  const current = styles[variant];

  return (
    <div className="flex min-w-0 flex-col justify-between rounded-2xl border border-border-green bg-white p-4 shadow-xs transition-all hover:border-accent-green/50 hover:shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className={`h-1.5 w-1.5 shrink-0 rounded-full ${current.dot}`}
          />

          <p className="truncate text-ui-base font-semibold uppercase tracking-wider text-secondary-text">
            {label}
          </p>
        </div>

        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${current.box}`}
        >
          {icon}
        </div>
      </div>

      <div className="mt-2.5">
        <p className="text-xl font-bold tracking-tight text-primary-text">
          {value.toLocaleString("id-ID")}
        </p>

        <p className="mt-0.5 truncate text-ui-base text-secondary-text">
          {description}
        </p>
      </div>
    </div>
  );
}

function PanelHeader({
  title,
  description,
  icon,
}: {
  title: string;
  description: string;
  icon?: ReactNode;
}) {
  return (
    <div className="flex shrink-0 items-center gap-3 border-b border-border-green px-5 py-3.5">
      {icon && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border-green bg-light-green text-primary-green">
          {icon}
        </div>
      )}

      <div className="min-w-0">
        <h2 className="text-ui-lg font-bold tracking-tight text-primary-text">
          {title}
        </h2>

        <p className="text-ui-base leading-4 text-secondary-text">
          {description}
        </p>
      </div>
    </div>
  );
}

function AttendanceChart({
  data,
}: {
  data: { label: string; jumlah: number }[];
}) {
  const colors: Record<string, string> = {
    Hadir: "bg-primary-green",
    Terlambat: "bg-amber-500",
    Izin: "bg-blue-500",
    Sakit: "bg-purple-500",
    Alpa: "bg-rose-500",
  };

  const total = data.reduce((sum, item) => sum + item.jumlah, 0);

  return (
    <div className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-ui-base font-medium text-secondary-text">
            Total presensi tercatat
          </p>

          <p className="mt-1 text-xl font-bold text-primary-text">
            {total.toLocaleString("id-ID")}
          </p>
        </div>

        <p className="text-ui-base text-secondary-text">Semua kegiatan</p>
      </div>

      <div
        className="flex h-3 w-full overflow-hidden rounded-full bg-border-green"
        role="img"
        aria-label={`Distribusi ${total} catatan presensi`}
      >
        {data.map((item) => (
          <div
            key={item.label}
            className={colors[item.label] ?? "bg-gray-400"}
            style={{
              width: total > 0 ? `${(item.jumlah / total) * 100}%` : "0%",
            }}
            title={`${item.label}: ${item.jumlah}`}
          />
        ))}
      </div>

      <div className="grid grid-cols-3 gap-x-4 gap-y-3 sm:grid-cols-5">
        {data.map((item) => (
          <div key={item.label} className="flex min-w-0 items-start gap-2">
            <span
              className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
                colors[item.label] ?? "bg-gray-400"
              }`}
            />

            <div className="min-w-0">
              <p className="text-ui-base text-secondary-text">{item.label}</p>

              <p className="mt-0.5 text-ui-lg font-semibold text-primary-text">
                {item.jumlah.toLocaleString("id-ID")}
              </p>
            </div>
          </div>
        ))}
      </div>

      {total === 0 && (
        <p className="pt-1 text-ui-base text-secondary-text">
          Belum ada presensi dengan status yang sudah ditetapkan.
        </p>
      )}
    </div>
  );
}

export default async function AdminPage() {
  const data = await getDashboardData();

  const judulAnggota = data.isSuperAdmin
    ? "Distribusi Generus Umum dan Pondok"
    : "Generus per Kelompok";

  const deskripsiAnggota = data.isSuperAdmin
    ? "Distribusi anggota Umum berdasarkan desa dan kelompok, serta anggota Pondok berdasarkan kelas Pelajar dan Santri."
    : "Jumlah Generus Umum di setiap kelompok pada desa Anda. Arahkan kursor atau ketuk bar untuk detail.";

  return (
    <PageContainer className="gap-4 py-5 lg:h-dvh lg:min-h-0 lg:overflow-hidden">
      <PageHeader
        eyebrow="DASHBOARD"
        title="Ringkasan Dashboard"
        description="Ringkasan data anggota, kegiatan, dan aktivitas presensi."
        className="shrink-0"
      />

      {data.error && (
        <div className="shrink-0 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-ui-lg text-red-600">
          Gagal memuat sebagian data dashboard. Periksa koneksi dan hak akses
          database.
        </div>
      )}

      <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryCard
          label="Total Generus"
          value={data.totalAnggota}
          description="Generus terdaftar"
          variant="orange"
          icon={<JamaahIcon className="h-4 w-4" />}
        />

        <SummaryCard
          label="Total Kegiatan"
          value={data.totalKegiatan}
          description="Seluruh kegiatan terdaftar"
          variant="teal"
          icon={<CalendarIcon className="h-4 w-4" />}
        />

        <SummaryCard
          label="Total Presensi"
          value={data.totalPresensi}
          description="Hadir, izin, sakit, alpa"
          variant="blue"
          icon={<PresensiIcon className="h-4 w-4" />}
        />

        <SummaryCard
          label="Kegiatan Aktif"
          value={data.kegiatanAktif}
          description="Jendela presensi aktif"
          variant="violet"
          icon={<ClockIcon className="h-4 w-4" />}
        />
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-2 lg:grid-rows-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        {/* Kegiatan Terdekat */}
        <section className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-border-green bg-white shadow-xs">
          <PanelHeader
            title="Kegiatan Terdekat"
            description="Kegiatan yang belum melewati waktu selesai."
            icon={<CalendarIcon className="h-4 w-4" />}
          />

          <div className="min-h-0 flex-1 overflow-y-auto">
            {data.kegiatanTerdekat.length === 0 ? (
              <div className="flex h-full min-h-20 items-center justify-center px-4 py-6 text-center text-ui-lg text-secondary-text">
                Belum ada kegiatan terdekat.
              </div>
            ) : (
              data.kegiatanTerdekat.map((kegiatan) => (
                <div
                  key={kegiatan.id}
                  className="border-b border-border-green px-5 py-3 transition-colors last:border-b-0 hover:bg-main-bg"
                >
                  <p className="truncate text-ui-lg font-semibold text-primary-text">
                    {kegiatan.nama}
                  </p>

                  <p className="mt-1 text-ui-lg text-secondary-text">
                    {formatRentangTanggal(
                      kegiatan.tanggal_mulai,
                      kegiatan.tanggal_selesai,
                    )}
                    {" · "}
                    {kegiatan.jam_mulai.slice(0, 5)}
                    {"–"}
                    {kegiatan.jam_selesai.slice(0, 5)}
                  </p>

                  {kegiatan.lokasi && (
                    <p className="mt-0.5 truncate text-ui-base text-secondary-text/80">
                      {kegiatan.lokasi}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </section>

        {/* Distribusi Presensi */}
        <section className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-border-green bg-white shadow-xs">
          <PanelHeader
            title="Distribusi Status Presensi"
            description="Jumlah catatan berdasarkan status pada seluruh kegiatan."
            icon={<PresensiIcon className="h-4 w-4" />}
          />

          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            <AttendanceChart data={data.statusDistribusi} />
          </div>
        </section>

        {/* Distribusi Anggota */}
        <section className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-border-green bg-white shadow-xs lg:col-span-2">
          <PanelHeader
            title={judulAnggota}
            description={deskripsiAnggota}
            icon={<GroupsIcon className="h-4 w-4" />}
          />

          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            <NestedBarChart
              data={data.anggotaDistribusi}
              pondok={data.isSuperAdmin ? data.pondokDistribusi : []}
              emptyMessage="Belum ada data anggota untuk ditampilkan."
              horizontalOnly={!data.isSuperAdmin}
            />
          </div>
        </section>
      </div>
    </PageContainer>
  );
}
