"use client";

import { forwardRef } from "react";
import { QRCodeSVG } from "qrcode.react";

import type { Mudamudi } from "../../backend/mudamudi/types";
import { toTitleCase } from "../../backend/mudamudi/format";

type Props = {
  data: Mudamudi;
  className?: string;
};

const MUDA_MUDI_QR_CARD_PREFIX = "SIKEMA:MUDA_MUDI:";

const MudamudiQRCard = forwardRef<HTMLDivElement, Props>(
  function MudamudiQRCard({ data, className }, ref) {
    const qrValue = `${MUDA_MUDI_QR_CARD_PREFIX}${data.qr_id}`;
    const gender = data.jenis_kelamin?.trim().toLowerCase();
    const displayName = toTitleCase(data.nama) || "-";

    const nameFontSize = Math.max(
      8,
      Math.min(11, 145 / (displayName.length * 0.58)),
    );

    const genderStyle =
      gender === "laki-laki"
        ? "bg-blue-50 text-blue-700 border-blue-100"
        : gender === "perempuan"
          ? "bg-pink-50 text-pink-700 border-pink-100"
          : "bg-gray-50 text-gray-600 border-gray-100";

    return (
      <div
        ref={ref}
        className={`box-border aspect-55/85 w-full max-w-55 overflow-hidden rounded-lg border border-border-green bg-white shadow-sm ${className ?? ""}`}
      >
        <div className="flex h-full flex-col">
          <div className="flex shrink-0 items-center justify-between bg-linear-to-br from-[#176B43] via-[#287A50] to-[#399765] px-3.5 py-3">
            <div className="min-w-0">
              <p className="text-ui-base font-bold tracking-widest text-white">
                GENERUS BANTUL
              </p>
              <p className="mt-0.5 text-ui-xs font-medium tracking-widest text-white/75">
                KARTU IDENTITAS GENERUS
              </p>
            </div>

            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15 p-1">
              <img
                src="/icon.webp"
                alt="Logo Generus Bantul"
                crossOrigin="anonymous"
                className="h-full w-full object-contain"
              />
            </div>
          </div>

          <div className="flex min-h-0 flex-1 flex-col items-center px-3.5 pt-1">
            <div className="flex shrink-0 items-center justify-center rounded-lg bg-white p-1">
              <QRCodeSVG
                value={qrValue}
                level="M"
                includeMargin
                size={160}
                className="block h-40 w-40 shrink-0"
              />
            </div>

            <p className="shrink-0 text-center font-mono text-ui-xs font-normal text-[#A0A9A2]">
              {data.qr_id}
            </p>

            <div className="mt-3 w-full shrink-0 border-t border-[#EDF0ED] pt-2">
              <div className="flex h-7.5 min-w-0 items-center gap-1.5">
                <div className="min-w-0 flex-1 overflow-hidden">
                  <p className="text-ui-xs font-medium uppercase tracking-[0.12em] text-[#929B95]">
                    Nama
                  </p>
                  <p
                    className="truncate whitespace-nowrap font-bold leading-tight text-[#26352B]"
                    style={{ fontSize: `${nameFontSize}px` }}
                  >
                    {displayName}
                  </p>
                </div>

                <span
                  className={`shrink-0 whitespace-nowrap rounded-full border px-2 py-1 text-ui-xs font-semibold ${genderStyle}`}
                >
                  {data.jenis_kelamin || "-"}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2">
                <div className="min-w-0">
                  <p className="text-ui-xs font-medium uppercase tracking-widest text-[#A0A9A2]">
                    Desa
                  </p>
                  <p className="mt-0.5 line-clamp-2 wrap-break-word text-ui-xs font-medium leading-tight text-[#657168]">
                    {data.desa || "-"}
                  </p>
                </div>

                <div className="min-w-0">
                  <p className="text-ui-xs font-medium uppercase tracking-widest text-[#A0A9A2]">
                    Asal
                  </p>
                  <p className="mt-0.5 line-clamp-2 wrap-break-word text-ui-xs font-medium leading-tight text-[#657168]">
                    {data.asal_peserta || "Umum"}
                  </p>
                </div>

                <div className="min-w-0">
                  <p className="text-ui-xs font-medium uppercase tracking-widest text-[#A0A9A2]">
                    Kelompok
                  </p>
                  <p className="mt-0.5 line-clamp-2 wrap-break-word text-ui-xs font-medium leading-tight text-[#657168]">
                    {data.kelompok || "-"}
                  </p>
                </div>
              </div>
            </div>

            <div className="min-h-0 flex-1" />
          </div>
        </div>
      </div>
    );
  },
);

export default MudamudiQRCard;
