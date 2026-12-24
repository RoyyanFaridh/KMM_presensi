import type { ReactNode } from "react";

import type { Kegiatan, FieldErrors } from "../../../backend/kegiatan/types";

import { KELOMPOK_BY_DESA } from "../../../backend/mudamudi/constants";

export type ActivityForm = {
  nama: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  jam_mulai: string;
  jam_selesai: string;
  lokasi: string;
};

export type ClientErrors = Partial<Record<keyof ActivityForm, string>>;

export type GroupMode = "all" | "specific";

export const STEPS = [
  {
    number: 1,
    title: "Informasi Kegiatan",
  },
  {
    number: 2,
    title: "Target Peserta",
  },
  {
    number: 3,
    title: "Panitia",
  },
  {
    number: 4,
    title: "Konfirmasi",
  },
] as const;

export function getKelompokByDesa(desa: string[]): string[] {
  const kelompok = desa.flatMap((namaDesa) => {
    const desaKey = namaDesa as keyof typeof KELOMPOK_BY_DESA;

    return KELOMPOK_BY_DESA[desaKey] ?? [];
  });

  return [...new Set(kelompok)];
}

export function getInitialGroupMode(initialData?: Kegiatan): GroupMode {
  return initialData?.kelompok?.length ? "specific" : "all";
}

export function validateActivity(activity: ActivityForm): ClientErrors {
  const errors: ClientErrors = {};

  if (!activity.nama.trim()) {
    errors.nama = "Nama kegiatan wajib diisi.";
  }

  if (!activity.tanggal_mulai) {
    errors.tanggal_mulai = "Tanggal mulai wajib diisi.";
  }

  if (!activity.tanggal_selesai) {
    errors.tanggal_selesai = "Tanggal selesai wajib diisi.";
  }

  if (
    activity.tanggal_mulai &&
    activity.tanggal_selesai &&
    activity.tanggal_selesai < activity.tanggal_mulai
  ) {
    errors.tanggal_selesai =
      "Tanggal selesai tidak boleh sebelum tanggal mulai.";
  }

  if (!activity.jam_mulai) {
    errors.jam_mulai = "Jam mulai wajib diisi.";
  }

  if (!activity.jam_selesai) {
    errors.jam_selesai = "Jam selesai wajib diisi.";
  }

  if (
    activity.tanggal_mulai &&
    activity.tanggal_selesai &&
    activity.tanggal_mulai === activity.tanggal_selesai &&
    activity.jam_mulai &&
    activity.jam_selesai &&
    activity.jam_selesai <= activity.jam_mulai
  ) {
    errors.jam_selesai = "Jam selesai harus setelah jam mulai.";
  }

  if (!activity.lokasi.trim()) {
    errors.lokasi = "Lokasi kegiatan wajib diisi.";
  }

  return errors;
}

type SectionHeadingProps = {
  title: string;
  description?: string;
  icon?: ReactNode;
};

export function SectionHeading({
  title,
  description,
  icon,
}: SectionHeadingProps) {
  return (
    <div className="flex items-start gap-3">
      {icon && (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-light-green text-primary-green">
          {icon}
        </div>
      )}

      <div className="min-w-0">
        <h3 className="text-ui-base font-semibold text-primary-text">
          {title}
        </h3>

        {description && (
          <p className="mt-1 text-ui-sm leading-5 text-secondary-text">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

type ChoiceLabelProps = {
  checked: boolean;
  disabled?: boolean;
  label: string;
  onChange: (checked: boolean) => void;
};

export function ChoiceLabel({
  checked,
  disabled = false,
  label,
  onChange,
}: ChoiceLabelProps) {
  return (
    <label
      className={[
        "flex min-h-9 min-w-0 cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 transition",
        checked
          ? "border-primary-green bg-light-green"
          : "border-border-green bg-white hover:border-accent-green/50 hover:bg-main-bg",
        disabled ? "cursor-not-allowed opacity-50" : "",
      ].join(" ")}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 shrink-0 accent-primary-green"
      />

      <span className="min-w-0 wrap-break-word text-ui-sm leading-4 text-primary-text">
        {label}
      </span>
    </label>
  );
}

type ModeOptionProps = {
  checked: boolean;
  disabled?: boolean;
  title: string;
  description?: string;
  onClick: () => void;
};

export function ModeOption({
  checked,
  disabled = false,
  title,
  description,
  onClick,
}: ModeOptionProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={[
        "flex min-w-0 flex-1 flex-col items-start rounded-lg border px-3 py-2.5 text-left transition",
        checked
          ? "border-primary-green bg-light-green"
          : "border-border-green bg-white hover:border-accent-green/50 hover:bg-main-bg",
        disabled ? "cursor-not-allowed opacity-50" : "",
      ].join(" ")}
    >
      <span className="text-ui-sm font-semibold text-primary-text">
        {title}
      </span>

      {description && (
        <span className="mt-1 text-ui-xs leading-4 text-secondary-text">
          {description}
        </span>
      )}
    </button>
  );
}

type SummaryValueProps = {
  label: string;
  children: ReactNode;
};

export function SummaryValue({ label, children }: SummaryValueProps) {
  return (
    <div className="min-w-0">
      <p className="text-ui-xs font-medium text-secondary-text">{label}</p>

      <div className="mt-1 wrap-break-word text-ui-sm font-medium text-primary-text">
        {children}
      </div>
    </div>
  );
}

type SectionActionProps = {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
};

export function SectionAction({
  children,
  onClick,
  disabled = false,
}: SectionActionProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="shrink-0 text-ui-sm font-semibold text-primary-green transition hover:text-hover-green disabled:cursor-not-allowed disabled:opacity-50"
    >
      {children}
    </button>
  );
}
