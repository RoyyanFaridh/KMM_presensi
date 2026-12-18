import Link from "next/link";
import type { ReactNode } from "react";
import { PageHeader as CommonPageHeader } from "../../../common";

export function PageHeader({ children }: { children?: ReactNode }) {
  return (
    <CommonPageHeader
      eyebrow="Presensi"
      title="Scan QR Generus"
      description="Gunakan kamera atau scanner alat untuk mencatat kehadiran Generus pada kegiatan."
      actions={
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/admin/presensi"
            aria-label="Kembali ke Presensi"
            title="Kembali ke Presensi"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border-green bg-white text-secondary-text transition hover:bg-main-bg hover:text-primary-text"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 19l-7-7m0 0 7-7m-7 7h18"
              />
            </svg>
          </Link>

          {children}
        </div>
      }
    />
  );
}
