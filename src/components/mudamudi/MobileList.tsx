"use client";

import type { ReactNode } from "react";
import type { Mudamudi } from "../../backend/mudamudi/types";
import {
  toTitleCase,
  getInitials,
  getAvatarColor,
} from "../../backend/mudamudi/format";
import {
  Button,
  IconButton,
  Badge,
  JamaahIcon,
  QRCodeIcon,
  DetailIcon,
  EditIcon,
  DeleteIcon,
} from "../common";

type Props = {
  data: Mudamudi[];
  onDetail: (s: Mudamudi) => void;
  onEdit: (s: Mudamudi) => void;
  onDelete: (s: Mudamudi) => void;
  onShowQR: (s: Mudamudi) => void;
  startIndex: number;
};

function DetailItem({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-lg bg-main-bg px-2.5 py-1.5">
      <p className="mb-0.5 text-ui-xs font-semibold uppercase tracking-[0.05em] text-secondary-text">
        {label}
      </p>

      <div className="min-w-0 text-ui-sm font-semibold leading-4 text-primary-text">
        {children}
      </div>
    </div>
  );
}

function EmptyMobileList() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border-green bg-card-bg px-5 py-7 text-center shadow-xs md:hidden">
      <div className="mx-auto flex max-w-sm flex-col items-center">
        <span className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-xl bg-light-green text-primary-green">
          <JamaahIcon className="h-4 w-4" />
        </span>

        <p className="text-ui-lg font-bold text-primary-text">
          Tidak ada data Generus
        </p>

        <p className="mt-1 text-ui-sm leading-4 text-secondary-text">
          Belum ada anggota yang cocok dengan filter atau pencarian saat ini.
        </p>
      </div>
    </div>
  );
}

export default function MobileList({
  data,
  onDetail,
  onEdit,
  onDelete,
  onShowQR,
  startIndex,
}: Props) {
  if (data.length === 0) {
    return <EmptyMobileList />;
  }

  return (
    <div className="md:hidden">
      <ul aria-label="Daftar Generus" className="space-y-2">
        {data.map((s, index) => {
          const avatarColor = getAvatarColor(s.nama);

          return (
            <li
              key={s.id}
              className="overflow-hidden rounded-xl border border-border-green bg-card-bg shadow-xs transition-shadow hover:shadow-sm motion-reduce:transition-none"
            >
              {/* Identitas */}
              <div className="p-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-ui-base font-bold text-white ring-2 ${avatarColor.ring}`}
                    style={{ backgroundColor: avatarColor.bg }}
                    aria-hidden="true"
                  >
                    {getInitials(s.nama)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="mb-0.5 flex items-center gap-1.5">
                      <span className="text-ui-xs font-semibold uppercase tracking-wider text-primary-green">
                        Generus
                      </span>

                      <span className="text-ui-xs text-secondary-text">
                        #{String(startIndex + index + 1).padStart(2, "0")}
                      </span>
                    </div>

                    <h3 className="wrap-break-word text-ui-lg font-bold leading-5 text-primary-text">
                      {toTitleCase(s.nama)}
                    </h3>
                  </div>

                  <div className="flex max-w-[38%] shrink-0 flex-col items-end gap-1">
                    <Badge variant="neutral" size="sm">
                      {s.jenjang || "-"}
                    </Badge>

                    <Badge
                      variant={
                        s.asal_peserta === "Pondok" ? "success" : "neutral"
                      }
                      size="sm"
                    >
                      {s.asal_peserta || "Umum"}
                    </Badge>
                  </div>
                </div>

                {/* Informasi */}
                <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                  <DetailItem label="Desa">
                    <span className="block truncate">{s.desa || "-"}</span>
                  </DetailItem>

                  <DetailItem label="Kelompok">
                    <span className="block truncate">{s.kelompok || "-"}</span>
                  </DetailItem>

                  <DetailItem label="Jenis Kelamin">
                    {s.jenis_kelamin === "Laki-laki"
                      ? "Laki-laki"
                      : s.jenis_kelamin === "Perempuan"
                        ? "Perempuan"
                        : "-"}
                  </DetailItem>

                  <DetailItem label="Tahun Lahir">
                    {s.tahun_lahir || "-"}
                  </DetailItem>
                </div>
              </div>

              {/* Aksi */}
              <div className="flex items-center gap-1.5 border-t border-border-green bg-main-bg/70 px-3 py-2">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  className="h-8! min-w-0 flex-1 rounded-lg! text-ui-sm!"
                  leftIcon={<QRCodeIcon className="h-3.5 w-3.5" />}
                  onClick={() => onShowQR(s)}
                  aria-label={`Tampilkan QR ${s.nama}`}
                >
                  Tampilkan QR
                </Button>

                <IconButton
                  label={`Detail ${s.nama}`}
                  onClick={() => onDetail(s)}
                  variant="neutral"
                  size="sm"
                  bordered
                >
                  <DetailIcon className="h-4 w-4" />
                </IconButton>

                <IconButton
                  label={`Edit ${s.nama}`}
                  onClick={() => onEdit(s)}
                  variant="neutral"
                  size="sm"
                  bordered
                >
                  <EditIcon className="h-4 w-4" />
                </IconButton>

                <IconButton
                  label={`Hapus ${s.nama}`}
                  onClick={() => onDelete(s)}
                  variant="danger"
                  size="sm"
                  bordered
                >
                  <DeleteIcon className="h-4 w-4" />
                </IconButton>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-2.5 text-center text-ui-sm text-secondary-text">
        Menampilkan{" "}
        <span className="font-semibold tabular-nums text-primary-text">
          {data.length}
        </span>{" "}
        Generus
      </p>
    </div>
  );
}
