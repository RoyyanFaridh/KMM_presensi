import React from "react";
import Link from "next/link";

export function PageHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <Link
            href="/admin/presensi"
            className="inline-flex items-center justify-center w-7 h-7 rounded-lg border border-gray-200 bg-white text-gray-500 hover:text-gray-900 hover:bg-gray-50 transition-colors shadow-xs"
            title="Kembali ke Presensi"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>
          </Link>
          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-teal-600">
            Presensi
          </p>
        </div>

        <h1 className="mt-1 text-xl font-semibold tracking-tight text-gray-900">
          Scan QR Generus
        </h1>

        <p className="mt-1 max-w-xl text-[10px] leading-4 text-gray-500 sm:text-xs">
          Gunakan kamera atau scanner alat untuk mencatat kehadiran Generus pada kegiatan.
        </p>
      </div>

      {children}
    </header>
  );
}
