"use client";

import type { Mudamudi } from "../../backend/mudamudi/types";
import {
  toTitleCase,
  getInitials,
  getAvatarColor,
} from "../../backend/mudamudi/format";
import { getKelasBadgeClass } from "../../backend/mudamudi/kelasBadge";

import { ModalWrapper, Badge, IconButton, Button, CloseIcon } from "../common";

type Props = {
  data: Mudamudi;
  onClose: () => void;
};

export default function DetailModal({ data, onClose }: Props) {
  const avatarColor = getAvatarColor(data.nama);

  function DetailItem({
    label,
    value,
  }: {
    label: string;
    value: string | number | null;
  }) {
    return (
      <div className="min-w-0">
        <p className="text-ui-sm font-semibold uppercase tracking-[0.05em] text-secondary-text">
          {label}
        </p>

        <p className="mt-1 wrap-break-word text-ui-base font-medium leading-4 text-primary-text">
          {value ?? "-"}
        </p>
      </div>
    );
  }

  return (
    <ModalWrapper onClose={onClose} ariaLabel={`Detail ${data.nama}`} size="md">
      <div className="flex max-h-[90dvh] min-h-0 w-full flex-col overflow-hidden bg-card-bg">
        {/* Header */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border-green px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-ui-base font-medium text-white ring-2 ${avatarColor.ring}`}
              style={{ backgroundColor: avatarColor.bg }}
            >
              {getInitials(data.nama)}
            </div>

            <div className="min-w-0">
              <h2 className="truncate text-ui-lg font-semibold leading-5 text-primary-text">
                {toTitleCase(data.nama)}
              </h2>

              <p className="mt-0.5 text-ui-sm leading-4 text-secondary-text">
                Detail Data Generus
              </p>
            </div>
          </div>

          <IconButton
            type="button"
            label="Tutup"
            onClick={onClose}
            variant="neutral"
            size="md"
          >
            <CloseIcon className="h-4 w-4" />
          </IconButton>
        </header>

        {/* Content */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
          {/* Wilayah & Status */}
          <section className="rounded-xl border border-border-green bg-main-bg p-3.5">
            <div className="mb-2.5 flex items-center justify-between gap-3">
              <h3 className="text-ui-base font-semibold tracking-tight text-primary-text">
                Wilayah & Status
              </h3>

              <span
                className={`inline-flex shrink-0 rounded-full border px-2 py-0.5 text-ui-sm font-medium ${getKelasBadgeClass(
                  data.kelas,
                )}`}
              >
                {data.kelas || "-"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <DetailItem label="Desa" value={data.desa} />

              <DetailItem label="Kelompok" value={data.kelompok} />

              <div className="min-w-0">
                <p className="text-ui-sm font-semibold uppercase tracking-[0.05em] text-secondary-text">
                  Asal Peserta
                </p>

                <div className="mt-1">
                  <Badge
                    variant={
                      data.asal_peserta === "Pondok" ? "success" : "neutral"
                    }
                    size="md"
                  >
                    {data.asal_peserta || "Umum"}
                  </Badge>
                </div>
              </div>

              <DetailItem label="Jenis Kelamin" value={data.jenis_kelamin} />
            </div>
          </section>

          {/* Informasi Pribadi */}
          <section className="rounded-xl border border-border-green bg-white p-3.5 shadow-xs">
            <h3 className="mb-2.5 text-ui-base font-semibold tracking-tight text-primary-text">
              Informasi Pribadi
            </h3>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <DetailItem label="Nama Lengkap" value={toTitleCase(data.nama)} />

              <DetailItem label="Tempat Lahir" value={data.tempat_lahir} />

              <DetailItem
                label="Tahun Lahir"
                value={
                  data.tahun_lahir !== null ? String(data.tahun_lahir) : null
                }
              />

              <DetailItem label="Jenjang" value={data.jenjang} />

              <DetailItem label="Pekerjaan" value={data.pekerjaan} />

              <DetailItem label="No. HP" value={data.no_hp} />

              <div className="col-span-2 sm:col-span-3">
                <DetailItem label="Alamat" value={data.alamat} />
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <footer className="flex shrink-0 items-center justify-end border-t border-border-green bg-main-bg px-4 py-3 sm:px-5">
          <Button type="button" variant="secondary" size="md" onClick={onClose}>
            Tutup
          </Button>
        </footer>
      </div>
    </ModalWrapper>
  );
}
