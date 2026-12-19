import Link from "next/link";
import type { ReactNode } from "react";

import {
  PageHeader as CommonPageHeader,
  ChevronLeftIcon,
} from "../../../common";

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
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border-green bg-white text-secondary-text transition-colors hover:border-accent-green hover:bg-main-bg hover:text-primary-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-green/30"
          >
            <ChevronLeftIcon className="h-4 w-4" />
          </Link>

          {children}
        </div>
      }
    />
  );
}
