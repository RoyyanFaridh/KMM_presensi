"use client";

import type { ActivityForm, GroupMode } from "./FormComponents";

import { SummaryValue, SectionHeading } from "./FormComponents";

/* =========================================================
 * TYPES
 * ======================================================= */

type ConfirmationStepProps = {
  hidden: boolean;

  activity: ActivityForm;

  selectedAsalPeserta: string[];
  asalPesertaLabel: string;

  selectedDesa: string[];
  isUmumSelected: boolean;

  groupMode: GroupMode;
  effectiveKelompok: string[];

  selectedKelasEffective: readonly string[];
  kelasLabel: string;

  jenjangMode: GroupMode;
  jenjangLabel: string;
  effectiveJenjang: string[];

  jenisKelaminLabel: string;

  goToStep: (nextStep: number) => void;
  loading: boolean;
};

/* =========================================================
 * HELPERS
 * ======================================================= */

function formatDate(value: string): string {
  if (!value) return "-";

  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatTime(value: string): string {
  if (!value) return "-";

  return value.replace(":", ".");
}

function formatList(values: readonly string[]): string {
  return values.length > 0 ? values.join(", ") : "-";
}

/* =========================================================
 * COMPONENT
 * ======================================================= */

export default function ConfirmationStep({
  hidden,
  activity,
  selectedAsalPeserta,
  asalPesertaLabel,
  selectedDesa,
  isUmumSelected,
  groupMode,
  effectiveKelompok,
  selectedKelasEffective,
  kelasLabel,
  jenjangMode,
  jenjangLabel,
  effectiveJenjang,
  jenisKelaminLabel,
  goToStep,
  loading,
}: ConfirmationStepProps) {
  const isPondokSelected = selectedAsalPeserta.includes("Pondok");

  const hasUmum = isUmumSelected;
  const hasPondok = isPondokSelected;

  const desaSummary = hasUmum
    ? formatList(selectedDesa)
    : "Tidak berlaku untuk Pondok";

  const kelompokSummary = !hasUmum
    ? "Tidak berlaku untuk Pondok"
    : groupMode === "all"
      ? "Semua kelompok"
      : formatList(effectiveKelompok);

  const kelasSummary = formatList(selectedKelasEffective);

  const jenjangSummary = !hasUmum
    ? "Tidak berlaku untuk Pondok"
    : jenjangMode === "all"
      ? "Semua jenjang pada kelas terpilih"
      : formatList(effectiveJenjang);

  return (
    <section
      hidden={hidden}
      aria-label="Konfirmasi kegiatan"
      className="space-y-5"
    >
      {/* Heading */}

      <div>
        <SectionHeading
          title="Periksa Kembali Kegiatan"
          description="Pastikan informasi dan target peserta sudah sesuai sebelum menyimpan kegiatan."
        />
      </div>

      {/* Informasi kegiatan */}

      <section className="space-y-3 rounded-xl border border-border-green bg-white p-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-ui-sm font-semibold text-primary-text">
            Informasi Kegiatan
          </h3>

          <button
            type="button"
            onClick={() => goToStep(1)}
            disabled={loading}
            className="shrink-0 text-ui-sm font-semibold text-primary-green transition hover:text-hover-green disabled:cursor-not-allowed disabled:opacity-50"
          >
            Ubah
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SummaryValue label="Nama Kegiatan">
            {activity.nama || "-"}
          </SummaryValue>

          <SummaryValue label="Lokasi">{activity.lokasi || "-"}</SummaryValue>

          <SummaryValue label="Tanggal Mulai">
            {formatDate(activity.tanggal_mulai)}
          </SummaryValue>

          <SummaryValue label="Tanggal Selesai">
            {formatDate(activity.tanggal_selesai)}
          </SummaryValue>

          <SummaryValue label="Jam Mulai">
            {formatTime(activity.jam_mulai)}
          </SummaryValue>

          <SummaryValue label="Jam Selesai">
            {formatTime(activity.jam_selesai)}
          </SummaryValue>
        </div>
      </section>

      {/* Target peserta */}

      <section className="space-y-4 rounded-xl border border-border-green bg-white p-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-ui-sm font-semibold text-primary-text">
            Target Peserta
          </h3>

          <button
            type="button"
            onClick={() => goToStep(2)}
            disabled={loading}
            className="shrink-0 text-ui-sm font-semibold text-primary-green transition hover:text-hover-green disabled:cursor-not-allowed disabled:opacity-50"
          >
            Ubah
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SummaryValue label="Asal Peserta">
            {asalPesertaLabel || "-"}
          </SummaryValue>

          <SummaryValue label="Desa">{desaSummary}</SummaryValue>

          <SummaryValue label="Kelompok">{kelompokSummary}</SummaryValue>

          <SummaryValue label="Kelas">
            {kelasLabel}
            {hasUmum && hasPondok && (
              <span className="mt-1 block text-ui-xs font-normal text-secondary-text">
                {kelasSummary}
              </span>
            )}
          </SummaryValue>

          <SummaryValue label="Jenjang">
            {jenjangLabel}
            {hasUmum && jenjangMode === "specific" && (
              <span className="mt-1 block text-ui-xs font-normal text-secondary-text">
                {formatList(effectiveJenjang)}
              </span>
            )}
          </SummaryValue>

          <SummaryValue label="Jenis Kelamin">
            {jenisKelaminLabel || "Semua peserta"}
          </SummaryValue>
        </div>

        {/* Informasi target campuran */}

        {hasUmum && hasPondok && (
          <div className="rounded-lg bg-light-green p-3">
            <p className="text-ui-sm leading-5 text-primary-text">
              Filter desa, kelompok, dan jenjang hanya berlaku untuk peserta
              Umum. Peserta Pondok tidak dibatasi oleh filter tersebut.
            </p>
          </div>
        )}

        {/* Informasi target Pondok saja */}

        {!hasUmum && hasPondok && (
          <div className="rounded-lg bg-light-green p-3">
            <p className="text-ui-sm leading-5 text-primary-text">
              Kegiatan ini ditujukan khusus untuk peserta Pondok. Filter desa,
              kelompok, dan jenjang tidak berlaku.
            </p>
          </div>
        )}
      </section>

      {/* Catatan */}

      <p className="text-ui-xs leading-5 text-secondary-text">
        Pastikan seluruh informasi sudah benar. Kegiatan akan menggunakan target
        peserta sesuai pilihan di atas.
      </p>
    </section>
  );
}
