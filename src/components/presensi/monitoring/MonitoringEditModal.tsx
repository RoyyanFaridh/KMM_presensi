"use client";

import { FormEvent, useEffect, useState } from "react";

import {
  MonitoringPeserta,
  PresensiStatus,
} from "../../../backend/presensi/types";

import {
  ModalWrapper,
  Button,
  IconButton,
  FormSelect,
  FormTextarea,
  EditIcon,
  CloseIcon,
  AlertCircleIcon,
} from "../../common";

import MonitoringStatusBadge from "./MonitoringStatusBadge";

type Props = {
  peserta: MonitoringPeserta | null;
  loading: boolean;
  error: string;
  onClose: () => void;
  onSave: (status: PresensiStatus, keterangan: string) => void;
};

const STATUS_OPTIONS: {
  value: PresensiStatus;
  label: string;
}[] = [
  { value: "hadir", label: "Hadir" },
  { value: "terlambat", label: "Terlambat" },
  { value: "izin", label: "Izin" },
  { value: "sakit", label: "Sakit" },
  { value: "alpa", label: "Alpa" },
];

function getInitialStatus(status: PresensiStatus | null): PresensiStatus | "" {
  return status ?? "";
}

function getStatusLabel(status: PresensiStatus | null) {
  if (!status) {
    return "Belum Hadir";
  }

  return STATUS_OPTIONS.find((item) => item.value === status)?.label ?? status;
}

export default function MonitoringEditModal({
  peserta,
  loading,
  error,
  onClose,
  onSave,
}: Props) {
  const [status, setStatus] = useState<PresensiStatus | "">("");
  const [keterangan, setKeterangan] = useState("");

  useEffect(() => {
    if (!peserta) {
      return;
    }

    setStatus(getInitialStatus(peserta.status));
    setKeterangan(peserta.keterangan ?? "");
  }, [peserta]);

  if (!peserta) {
    return null;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading || !status) {
      return;
    }

    onSave(status, keterangan.trim());
  }

  return (
    <ModalWrapper
      onClose={onClose}
      size="md"
      ariaLabel="Edit status presensi"
      className="max-h-[90dvh] overflow-hidden"
    >
      <div className="flex min-w-0 flex-col">
        {/* HEADER */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border-green px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-accent-green/30 bg-hover-green text-primary-green">
              <EditIcon className="h-4 w-4" />
            </div>

            <div className="min-w-0">
              <h2 className="text-ui-lg font-semibold tracking-tight text-primary-text">
                Edit Status Presensi
              </h2>

              <p className="truncate text-ui-base text-secondary-text">
                {peserta.nama}
              </p>
            </div>
          </div>

          <IconButton
            type="button"
            variant="ghost"
            size="sm"
            label="Tutup"
            onClick={onClose}
            disabled={loading}
          >
            <CloseIcon className="h-4 w-4" />
          </IconButton>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex max-h-[72dvh] min-h-0 flex-col overflow-hidden"
        >
          {/* CONTENT */}
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5">
            {/* INFORMASI PESERTA */}
            <section>
              <h3 className="mb-2 text-ui-lg font-semibold text-primary-text">
                Informasi Peserta
              </h3>

              <div className="rounded-xl border border-border-green bg-main-bg p-3.5">
                <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                  <div className="min-w-0">
                    <p className="text-ui-sm font-semibold uppercase tracking-wider text-secondary-text">
                      Desa
                    </p>

                    <p className="mt-0.5 truncate text-ui-lg font-medium text-primary-text">
                      {peserta.desa}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="text-ui-sm font-semibold uppercase tracking-wider text-secondary-text">
                      Kelompok
                    </p>

                    <p className="mt-0.5 truncate text-ui-lg font-medium text-primary-text">
                      {peserta.kelompok}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="text-ui-sm font-semibold uppercase tracking-wider text-secondary-text">
                      Kelas
                    </p>

                    <p className="mt-0.5 truncate text-ui-lg font-medium text-primary-text">
                      {peserta.kelas}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="text-ui-sm font-semibold uppercase tracking-wider text-secondary-text">
                      Status Saat Ini
                    </p>

                    <div className="mt-1">
                      <MonitoringStatusBadge status={peserta.status} />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* STATUS */}
            <section>
              <label
                htmlFor="monitoring-edit-status"
                className="mb-1.5 block text-ui-lg font-medium text-secondary-text"
              >
                Status Presensi
              </label>

              <FormSelect
                id="monitoring-edit-status"
                name="status"
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value as PresensiStatus | "")
                }
                options={STATUS_OPTIONS}
                placeholder="Pilih status presensi"
                disabled={loading}
                required
                error={error || undefined}
              />

              {!status && !error && (
                <p className="mt-1 text-ui-base text-secondary-text">
                  Pilih status untuk menyimpan perubahan.
                </p>
              )}
            </section>

            {/* KETERANGAN */}
            <section>
              <label
                htmlFor="monitoring-edit-keterangan"
                className="mb-1.5 block text-ui-lg font-medium text-secondary-text"
              >
                Keterangan
                <span className="ml-1 font-normal text-secondary-text">
                  (opsional)
                </span>
              </label>

              <FormTextarea
                id="monitoring-edit-keterangan"
                name="keterangan"
                value={keterangan}
                onChange={(event) => setKeterangan(event.target.value)}
                disabled={loading}
                rows={3}
                placeholder="Tambahkan keterangan..."
                maxLength={500}
              />

              <p className="mt-1 text-right text-ui-base text-secondary-text">
                {keterangan.length}/500
              </p>
            </section>

            {/* ERROR */}
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-status-danger/20 bg-status-danger/5 px-3 py-2.5"
              >
                <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-status-danger" />

                <p className="text-ui-lg leading-5 text-status-danger">
                  {error}
                </p>
              </div>
            )}
          </div>

          {/* FOOTER */}
          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-border-green bg-main-bg/50 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={loading}
              className="w-full sm:w-auto"
            >
              Batal
            </Button>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={loading || !status}
              isLoading={loading}
              className="w-full sm:w-auto"
            >
              Simpan
            </Button>
          </div>
        </form>
      </div>
    </ModalWrapper>
  );
}
