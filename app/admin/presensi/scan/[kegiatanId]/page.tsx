"use client";

import { useParams } from "next/navigation";
import CheckinScanner from "../../../../../src/components/presensi/CheckinScanner";

export default function Page() {
  const params = useParams();
  const kegiatanId = Number(params.kegiatanId);

  if (!Number.isInteger(kegiatanId) || kegiatanId <= 0) {
    return (
      <main className="sikema-ui-match min-h-screen bg-main-bg px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl">
          <div className="rounded-xl border border-status-danger/20 bg-card-bg p-5">
            <p className="text-ui-lg font-medium text-status-danger">
              ID kegiatan tidak valid.
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="sikema-ui-match min-h-dvh min-w-0 bg-main-bg xl:h-dvh xl:overflow-hidden">
      <CheckinScanner kegiatanId={kegiatanId} />
    </main>
  );
}
