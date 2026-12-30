"use client";

import type { ActivityForm } from "./FormComponents";
import type { FieldErrors } from "../../../backend/kegiatan/types";

import { FormInput, FormDatePicker } from "../../common";

export type ActivitySesiForm = {
  id?: number;
  nama_sesi: string;
  mulai_at: string;
  selesai_at: string;
};

export type ActivityInfoStepProps = {
  hidden: boolean;
  activity: ActivityForm;
  loading: boolean;
  fieldErrors: FieldErrors;
  getFieldError: (field: keyof ActivityForm) => string | undefined;
  updateActivity: (field: keyof ActivityForm, value: string) => void;

  multiSesi: boolean;
  sesi: ActivitySesiForm[];
  onMultiSesiChange: (value: boolean) => void;
  onSesiChange: (value: ActivitySesiForm[]) => void;
};

const toDateTimeLocal = (date: string, time: string) => {
  if (!date || !time) return "";
  return `${date.slice(0, 10)}T${time.slice(0, 5)}`;
};

const getDate = (value: string) => value?.slice(0, 10) ?? "";
const getTime = (value: string) => value?.slice(11, 16) ?? "";

export default function ActivityInfoStep({
  hidden,
  activity,
  loading,
  getFieldError,
  updateActivity,
  multiSesi,
  sesi,
  onMultiSesiChange,
  onSesiChange,
}: ActivityInfoStepProps) {
  /**
   * Sinkronisasi jadwal utama kegiatan dengan:
   * - Waktu mulai sesi pertama.
   * - Waktu selesai sesi terakhir.
   */
  const syncActivitySchedule = (items: ActivitySesiForm[]) => {
    if (items.length === 0) return;

    const first = items[0];
    const last = items[items.length - 1];

    updateActivity(
      "tanggal_mulai",
      first.mulai_at ? getDate(first.mulai_at) : "",
    );

    updateActivity("jam_mulai", first.mulai_at ? getTime(first.mulai_at) : "");

    updateActivity(
      "tanggal_selesai",
      last.selesai_at ? getDate(last.selesai_at) : "",
    );

    updateActivity(
      "jam_selesai",
      last.selesai_at ? getTime(last.selesai_at) : "",
    );
  };

  /**
   * Hidden input menggunakan data sesi secara langsung.
   *
   * Dengan demikian, FormData tidak bergantung pada
   * sinkronisasi state activity yang bisa tertinggal.
   */
  const firstSesi = sesi[0];
  const lastSesi = sesi[sesi.length - 1];

  const tanggalMulaiMulti = firstSesi?.mulai_at
    ? getDate(firstSesi.mulai_at)
    : "";

  const jamMulaiMulti = firstSesi?.mulai_at ? getTime(firstSesi.mulai_at) : "";

  const tanggalSelesaiMulti = lastSesi?.selesai_at
    ? getDate(lastSesi.selesai_at)
    : "";

  const jamSelesaiMulti = lastSesi?.selesai_at
    ? getTime(lastSesi.selesai_at)
    : "";

  const updateSessions = (items: ActivitySesiForm[]) => {
    onSesiChange(items);

    if (multiSesi) {
      syncActivitySchedule(items);
    }
  };

  const handleAddSesi = () => {
    const nextSesi: ActivitySesiForm[] = [
      ...sesi,
      {
        nama_sesi: `Sesi ${sesi.length + 1}`,
        mulai_at: "",
        selesai_at: "",
      },
    ];

    updateSessions(nextSesi);
  };

  const handleRemoveSesi = (index: number) => {
    if (sesi.length <= 2) return;

    const nextSesi = sesi
      .filter((_, i) => i !== index)
      .map((item, i) => ({
        ...item,
        nama_sesi: item.nama_sesi || `Sesi ${i + 1}`,
      }));

    updateSessions(nextSesi);
  };

  const handleUpdateSesi = (
    index: number,
    field: keyof ActivitySesiForm,
    value: string,
  ) => {
    const nextSesi = sesi.map((item, i) =>
      i === index ? { ...item, [field]: value } : item,
    );

    updateSessions(nextSesi);
  };

  const handleMultiSesiChange = (value: boolean) => {
    onMultiSesiChange(value);

    if (value) {
      const currentSesi: ActivitySesiForm[] =
        sesi.length >= 2
          ? sesi
          : [
              {
                nama_sesi: "Sesi 1",
                mulai_at: toDateTimeLocal(
                  activity.tanggal_mulai,
                  activity.jam_mulai,
                ),
                selesai_at: toDateTimeLocal(
                  activity.tanggal_selesai || activity.tanggal_mulai,
                  activity.jam_selesai,
                ),
              },
              {
                nama_sesi: "Sesi 2",
                mulai_at: "",
                selesai_at: "",
              },
            ];

      onSesiChange(currentSesi);
      syncActivitySchedule(currentSesi);

      return;
    }

    const first = sesi[0];

    if (first?.mulai_at && first?.selesai_at) {
      updateActivity("tanggal_mulai", getDate(first.mulai_at));
      updateActivity("tanggal_selesai", getDate(first.selesai_at));
      updateActivity("jam_mulai", getTime(first.mulai_at));
      updateActivity("jam_selesai", getTime(first.selesai_at));
    }
  };

  const handleSingleScheduleChange = (
    field: "mulai_at" | "selesai_at",
    value: string,
  ) => {
    const current = sesi[0] ?? {
      nama_sesi: "Sesi 1",
      mulai_at: "",
      selesai_at: "",
    };

    const next: ActivitySesiForm[] = [
      {
        ...current,
        [field]: value,
      },
    ];

    onSesiChange(next);

    if (field === "mulai_at") {
      updateActivity("tanggal_mulai", value ? getDate(value) : "");

      updateActivity("jam_mulai", value ? getTime(value) : "");
    }

    if (field === "selesai_at") {
      updateActivity("tanggal_selesai", value ? getDate(value) : "");

      updateActivity("jam_selesai", value ? getTime(value) : "");
    }
  };

  return (
    <section
      hidden={hidden}
      aria-label="Informasi kegiatan"
      className="space-y-5"
    >
      {/* Jadwal utama untuk FormData pada mode beberapa sesi */}
      {multiSesi && (
        <>
          <input type="hidden" name="tanggal_mulai" value={tanggalMulaiMulti} />

          <input
            type="hidden"
            name="tanggal_selesai"
            value={tanggalSelesaiMulti}
          />

          <input type="hidden" name="jam_mulai" value={jamMulaiMulti} />

          <input type="hidden" name="jam_selesai" value={jamSelesaiMulti} />
        </>
      )}

      {/* Nama kegiatan */}
      <FormInput
        id="nama"
        name="nama"
        type="text"
        label="Nama Kegiatan"
        placeholder="Masukkan nama kegiatan"
        value={activity.nama}
        onChange={(event) => updateActivity("nama", event.target.value)}
        inputSize="md"
        autoComplete="off"
        disabled={loading}
        required
        error={getFieldError("nama")}
      />

      {/* Jadwal dan sesi */}
      <div className="space-y-3 rounded-xl border border-border-green bg-card-bg p-4">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-primary-text">
            Jadwal & Sesi Presensi
          </h3>

          <p className="text-xs leading-relaxed text-secondary-text">
            Atur waktu berlangsungnya kegiatan sekaligus periode presensinya.
          </p>
        </div>

        {/* Pilihan jumlah sesi */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => handleMultiSesiChange(false)}
            aria-pressed={!multiSesi}
            className={`rounded-lg border px-3 py-2.5 text-left transition ${
              !multiSesi
                ? "border-primary-green bg-light-green"
                : "border-border-green bg-card-bg hover:bg-main-bg"
            }`}
          >
            <span className="block text-xs font-semibold text-primary-text">
              Satu sesi
            </span>

            <span className="mt-1 block text-ui-base leading-relaxed text-secondary-text">
              Satu periode presensi.
            </span>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => handleMultiSesiChange(true)}
            aria-pressed={multiSesi}
            className={`rounded-lg border px-3 py-2.5 text-left transition ${
              multiSesi
                ? "border-primary-green bg-light-green"
                : "border-border-green bg-card-bg hover:bg-main-bg"
            }`}
          >
            <span className="block text-xs font-semibold text-primary-text">
              Beberapa sesi
            </span>

            <span className="mt-1 block text-ui-base leading-relaxed text-secondary-text">
              Beberapa periode presensi.
            </span>
          </button>
        </div>

        {!multiSesi ? (
          <div className="space-y-3 border-t border-border-green pt-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-primary-text">
                Sesi 1
              </span>

              <span className="rounded-full bg-light-green px-2 py-0.5 text-ui-sm font-medium text-primary-green">
                Satu sesi
              </span>
            </div>

            <div className="space-y-3">
              <FormDatePicker
                id="tanggal_mulai"
                name="tanggal_mulai"
                label="Tanggal Mulai"
                value={activity.tanggal_mulai}
                onChange={(event) => {
                  const date = event.target.value;

                  updateActivity("tanggal_mulai", date);

                  if (
                    !activity.tanggal_selesai ||
                    activity.tanggal_selesai === activity.tanggal_mulai
                  ) {
                    updateActivity("tanggal_selesai", date);
                  }
                }}
                inputSize="md"
                disabled={loading}
                required
                error={getFieldError("tanggal_mulai")}
              />

              <FormDatePicker
                id="tanggal_selesai"
                name="tanggal_selesai"
                label="Tanggal Selesai"
                min={activity.tanggal_mulai || undefined}
                value={activity.tanggal_selesai}
                onChange={(event) =>
                  updateActivity("tanggal_selesai", event.target.value)
                }
                inputSize="md"
                disabled={loading}
                required
                error={getFieldError("tanggal_selesai")}
              />

              <div className="grid grid-cols-2 gap-3">
                <FormInput
                  id="jam_mulai"
                  name="jam_mulai"
                  type="time"
                  label="Jam Mulai"
                  value={activity.jam_mulai}
                  onChange={(event) =>
                    updateActivity("jam_mulai", event.target.value)
                  }
                  inputSize="md"
                  disabled={loading}
                  required
                  error={getFieldError("jam_mulai")}
                />

                <FormInput
                  id="jam_selesai"
                  name="jam_selesai"
                  type="time"
                  label="Jam Selesai"
                  value={activity.jam_selesai}
                  onChange={(event) =>
                    updateActivity("jam_selesai", event.target.value)
                  }
                  inputSize="md"
                  disabled={loading}
                  required
                  error={getFieldError("jam_selesai")}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3 border-t border-border-green pt-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h4 className="text-xs font-semibold text-primary-text">
                  Daftar Sesi
                </h4>

                <p className="mt-0.5 text-ui-base text-secondary-text">
                  Atur jadwal setiap sesi secara berurutan.
                </p>
              </div>

              <span className="shrink-0 rounded-full bg-light-green px-2 py-0.5 text-ui-sm font-medium text-primary-green">
                {sesi.length} sesi
              </span>
            </div>

            {sesi.map((item, index) => (
              <div
                key={item.id ?? `sesi-${index}`}
                className="space-y-2.5 rounded-lg border border-border-green bg-card-bg p-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-primary-text">
                    Sesi {index + 1}
                  </span>

                  {sesi.length > 2 && (
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => handleRemoveSesi(index)}
                      className="rounded-md px-2 py-1 text-ui-base font-medium text-status-danger transition hover:bg-red-50 disabled:opacity-50"
                    >
                      Hapus sesi
                    </button>
                  )}
                </div>

                <FormInput
                  id={`nama_sesi_${index}`}
                  name={`nama_sesi_${index}`}
                  type="text"
                  label="Nama Sesi"
                  placeholder={`Contoh: Sesi ${index + 1}`}
                  value={item.nama_sesi}
                  onChange={(event) =>
                    handleUpdateSesi(index, "nama_sesi", event.target.value)
                  }
                  inputSize="md"
                  disabled={loading}
                  required
                />

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <FormInput
                    id={`mulai_sesi_${index}`}
                    name={`mulai_sesi_${index}`}
                    type="datetime-local"
                    label="Mulai Sesi"
                    value={item.mulai_at}
                    onChange={(event) =>
                      handleUpdateSesi(index, "mulai_at", event.target.value)
                    }
                    inputSize="md"
                    disabled={loading}
                    required
                  />

                  <FormInput
                    id={`selesai_sesi_${index}`}
                    name={`selesai_sesi_${index}`}
                    type="datetime-local"
                    label="Selesai Sesi"
                    value={item.selesai_at}
                    onChange={(event) =>
                      handleUpdateSesi(index, "selesai_at", event.target.value)
                    }
                    inputSize="md"
                    disabled={loading}
                    required
                  />
                </div>

                <p className="text-ui-base leading-relaxed text-secondary-text">
                  Sesi dapat melewati tengah malam. Pastikan waktu selesai lebih
                  besar daripada waktu mulai.
                </p>
              </div>
            ))}

            <button
              type="button"
              disabled={loading}
              onClick={handleAddSesi}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-primary-green px-3 py-2 text-xs font-medium text-primary-green transition hover:bg-light-green disabled:opacity-50"
            >
              <span className="text-base leading-none">+</span>
              Tambah Sesi
            </button>
          </div>
        )}
      </div>

      {/* Lokasi */}
      <FormInput
        id="lokasi"
        name="lokasi"
        type="text"
        label="Lokasi Kegiatan"
        placeholder="Masukkan lokasi kegiatan"
        value={activity.lokasi}
        onChange={(event) => updateActivity("lokasi", event.target.value)}
        inputSize="md"
        disabled={loading}
        required
        error={getFieldError("lokasi")}
      />
    </section>
  );
}
