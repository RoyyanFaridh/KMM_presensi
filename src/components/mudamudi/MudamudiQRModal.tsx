"use client";

import { useRef, useState } from "react";
import { toPng } from "html-to-image";

import type { Mudamudi } from "../../backend/mudamudi/types";
import MudamudiQRCard from "./MudamudiQRCard";

type Props = {
  data: Mudamudi;
  onClose: () => void;
};

export default function MudamudiQRModal({ data, onClose }: Props) {
  const [isDownloading, setIsDownloading] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  async function handleDownload() {
    if (!cardRef.current || isDownloading) {
      return;
    }

    try {
      setIsDownloading(true);

      await document.fonts?.ready;

      const logo = cardRef.current.querySelector("img");

      if (logo && !logo.complete) {
        await new Promise<void>((resolve) => {
          logo.onload = () => resolve();
          logo.onerror = () => resolve();
        });
      }

      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 4,
        backgroundColor: "#FFFFFF",
        cacheBust: true,
      });

      const safeName =
        data.nama
          ?.trim()
          .replace(/[^a-zA-Z0-9\s-_]/g, "")
          .replace(/\s+/g, "-") || "Generus";

      const safeKelompok = (data.kelompok || "Generus")
        .trim()
        .replace(/[^a-zA-Z0-9\s-_]/g, "")
        .replace(/\s+/g, "-");

      const link = document.createElement("a");

      link.download = `QR_${safeName}_${safeKelompok}.png`;
      link.href = dataUrl;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error("Gagal mengunduh QR:", error);
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6 backdrop-blur-sm">
      <div className="relative flex max-h-[95vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-border-green bg-white shadow-2xl">
        <div className="flex shrink-0 items-center justify-between border-b border-[#EDF0ED] px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAF4ED] text-[#287A50]">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <rect x="4" y="4" width="16" height="16" rx="2" />
                <path
                  strokeLinecap="round"
                  d="M8 8h3M8 12h1M8 16h3M13 8h3M13 12h3M13 16h3"
                />
              </svg>
            </div>

            <div className="min-w-0">
              <h2 className="text-ui-lg font-semibold tracking-tight text-primary-text">
                Kartu QR Generus
              </h2>
              <p className="mt-0.5 text-ui-lg text-[#89928C]">
                Kartu identitas presensi digital
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            title="Tutup"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#89928C] transition hover:bg-[#F3F6F3] hover:text-primary-text"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 6l12 12M18 6 6 18"
              />
            </svg>
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto bg-[#F6F8F6] px-5 py-7">
          <div className="flex justify-center">
            <MudamudiQRCard ref={cardRef} data={data} />
          </div>

          <div className="mt-5 text-center">
            <p className="text-ui-lg font-medium text-[#46534A]">
              Preview kartu QR
            </p>
            <p className="mt-1 text-ui-base text-[#929B95]">
              Ukuran cetak 55 × 85 mm · Portrait
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[#EDF0ED] bg-white px-5 py-4">
          <div className="min-w-0">
            <p className="text-ui-lg font-medium text-[#46534A]">
              Kartu QR Personal
            </p>
            <p className="mt-1 text-ui-base text-[#929B95]">
              Format PNG · Resolusi tinggi
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-[#E2E8E3] bg-white px-3.5 text-ui-lg font-medium text-[#46534A] transition hover:bg-[#F5F7F5]"
            >
              Tutup
            </button>

            <button
              type="button"
              onClick={handleDownload}
              disabled={isDownloading}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-[#287A50] px-4 text-ui-lg font-semibold text-white transition hover:bg-[#206440] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isDownloading ? (
                <>
                  <svg
                    className="h-3.5 w-3.5 animate-spin"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <circle
                      cx="12"
                      cy="12"
                      r="9"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="opacity-25"
                    />
                    <path
                      d="M21 12a9 9 0 0 0-9-9"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                  Menyiapkan...
                </>
              ) : (
                <>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="h-4 w-4"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 3v12m-5-5 5 5 5-5M5 21h14"
                    />
                  </svg>
                  Download PNG
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
