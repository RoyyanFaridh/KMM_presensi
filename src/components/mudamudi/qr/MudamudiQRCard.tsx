"use client";

import { forwardRef } from "react";
import { QRCodeSVG } from "qrcode.react";

import type { Mudamudi } from "../../../backend/mudamudi/types";
import { toTitleCase } from "../../../backend/mudamudi/format";

type Props = {
  data: Mudamudi;
  className?: string;
};

const MUDA_MUDI_QR_CARD_PREFIX = "SIKEMA:MUDA_MUDI:";

const CARD_COLOR = "#145638";

const abbreviateLastName = (name: string) => {
  const words = name.trim().split(/\s+/);

  if (words.length < 2) return name;

  const lastWord = words[words.length - 1];

  words[words.length - 1] = `${Array.from(lastWord)[0]}.`;

  return words.join(" ");
};

const MaleIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-full w-full"
    aria-hidden="true"
  >
    <circle cx="10" cy="14" r="5.5" />
    <path d="m14 10 6-6" />
    <path d="M15 4h5v5" />
  </svg>
);

const FemaleIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-full w-full"
    aria-hidden="true"
  >
    <circle cx="12" cy="9" r="5.5" />
    <path d="M12 14.5v6" />
    <path d="M9 18h6" />
  </svg>
);

const MudamudiQRCard = forwardRef<HTMLDivElement, Props>(
  function MudamudiQRCard({ data, className }, ref) {
    const qrValue = `${MUDA_MUDI_QR_CARD_PREFIX}${data.qr_id}`;

    const displayName = toTitleCase(data.nama) || "-";
    const abbreviatedName = abbreviateLastName(displayName);

    const displayGroup =
      [data.desa, data.kelompok]
        .filter((value) => value?.trim())
        .map((value) => toTitleCase(value!.trim()))
        .join(" · ") || "-";

    const gender = data.jenis_kelamin?.trim().toLowerCase();

    const isMale = gender === "laki-laki";
    const isFemale = gender === "perempuan";

    return (
      <div
        ref={ref}
        className={`relative isolate box-border aspect-1318/2038 w-full max-w-55 overflow-hidden rounded-[5px] bg-white font-[Roboto,Arial,sans-serif] shadow-sm ${className ?? ""}`}
      >
        {/* Background image / KMM watermark */}
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <img
            src="/qr/logo-KMM-bantul-2.webp"
            alt=""
            aria-hidden="true"
            crossOrigin="anonymous"
            draggable={false}
            className="
              absolute
              left-[40%]
              top-[20%]
              aspect-square
              w-[220%]
              max-w-none
              -translate-x-1/2
              -translate-y-1/2
              rotate-90
              select-none
              opacity-[0.12]
            "
            style={{
              filter:
                "brightness(0) saturate(100%) invert(29%) sepia(24%) saturate(1200%) hue-rotate(105deg) brightness(85%) contrast(95%)",
            }}
          />
        </div>

        {/* Background gradient overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-2 z-1 h-full"
          style={{
            background:
              "linear-gradient(360deg, #FFFFFF 10%, rgba(255,255,255,0.85) 20%, rgba(255,255,255,0.35) 60%, rgba(255,255,255,0) 100%)",
          }}
        />

        {/* QR section */}
        <section
          aria-label="QR Code anggota"
          className="absolute left-1/2 top-[10%] z-10 flex w-[62.6707%] -translate-x-1/2 flex-col items-center"
        >
          <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg p-[2%]">
            <QRCodeSVG
              value={qrValue}
              level="H"
              includeMargin
              bgColor="transparent"
              fgColor={CARD_COLOR}
              className="block h-full w-full"
            />
          </div>

          <p className="mt-0.5 w-full truncate text-center text-[6px] font-medium leading-normal tracking-normal text-[#145638]">
            {data.qr_id}
          </p>
        </section>

        {/* Member information */}
        <section
          aria-label="Informasi anggota"
          className="absolute left-[6.0698%] top-[75%] z-10 flex w-[87.9363%] items-center justify-center gap-[13.0284%]"
        >
          {/* Name, village, and group */}
          <div className="flex w-[76.2726%] min-w-0 flex-col items-start gap-0.5">
            <h2
              title={displayName}
              className="
                line-clamp-2
                w-full
                wrap-break-word
                text-ui-lg
                font-bold
                leading-tight
                tracking-[0.24px]
                text-[#145638]
              "
            >
              {abbreviatedName}
            </h2>

            <p
              title={displayGroup}
              className="w-full truncate text-[8px] font-normal leading-normal tracking-normal text-[#145638]"
            >
              {displayGroup}
            </p>
          </div>

          {/* Gender icon */}
          <div
            role="img"
            aria-label={data.jenis_kelamin || "Jenis kelamin tidak diketahui"}
            className="
              flex
              h-[19.36px]
              w-[19.36px]
              shrink-0
              items-center
              justify-center
              rounded-[5px]
              border
              border-[#145638]/20
              bg-[#145638]/10
              p-0.5
              text-[#145638]
            "
          >
            {isMale ? (
              <MaleIcon />
            ) : isFemale ? (
              <FemaleIcon />
            ) : (
              <span className="text-ui-sm">?</span>
            )}
          </div>
        </section>

        {/* Footer */}
        <footer className="absolute left-1/2 top-[95%] z-10 -translate-x-1/2 whitespace-nowrap">
          <p className="text-[5px] font-normal leading-normal tracking-[0.267px] text-[#145638]">
            GENERUS BANTUL
          </p>
        </footer>
      </div>
    );
  },
);

MudamudiQRCard.displayName = "MudamudiQRCard";

export default MudamudiQRCard;
