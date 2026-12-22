"use client";

import type { ActivityForm } from "./FormComponents";
import type { FieldErrors } from "../../../backend/kegiatan/types";

import { FormInput, FormDatePicker } from "../../common";

export type ActivityInfoStepProps = {
  hidden: boolean;
  activity: ActivityForm;
  loading: boolean;
  fieldErrors: FieldErrors;
  getFieldError: (field: keyof ActivityForm) => string | undefined;
  updateActivity: (field: keyof ActivityForm, value: string) => void;
};

export default function ActivityInfoStep({
  hidden,
  activity,
  loading,
  getFieldError,
  updateActivity,
}: ActivityInfoStepProps) {
  return (
    <section
      hidden={hidden}
      aria-label="Informasi kegiatan"
      className="space-y-5"
    >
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

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <FormDatePicker
          id="tanggal_mulai"
          name="tanggal_mulai"
          label="Tanggal Mulai"
          value={activity.tanggal_mulai}
          onChange={(event) =>
            updateActivity("tanggal_mulai", event.target.value)
          }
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
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <FormInput
          id="jam_mulai"
          name="jam_mulai"
          type="time"
          label="Jam Mulai"
          value={activity.jam_mulai}
          onChange={(event) => updateActivity("jam_mulai", event.target.value)}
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
