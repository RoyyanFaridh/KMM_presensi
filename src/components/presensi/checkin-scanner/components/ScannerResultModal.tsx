import { useEffect, useState } from "react";
import type {
  FailureMeta,
  ScanResult,
  TargetFailureReason,
  Tone,
} from "../types";
import { getDisplayDuration, formatWaktu } from "../utils";
import { TONES, FAILURE_FALLBACK } from "../constants";

const TARGET_REASON_LABELS: Record<TargetFailureReason, string> = {
  desa: "Bukan sasaran desa",
  kelompok: "Bukan sasaran kelompok",
  asal_peserta: "Bukan sasaran asal peserta",
  kelas: "Bukan sasaran kelas",
  jenjang: "Bukan sasaran jenjang",
  jenis_kelamin: "Bukan sasaran jenis kelamin",
};

export function ResultTimer({
  barClass,
  duration,
}: {
  barClass: string;
  duration: number;
}) {
  const [running, setRunning] = useState(false);

  useEffect(() => {
    setRunning(false);
    const id = window.setTimeout(() => {
      setRunning(true);
    }, 30);

    return () => window.clearTimeout(id);
  }, [duration, barClass]);

  return (
    <div className="h-1 w-full overflow-hidden bg-gray-100">
      <div
        className={`h-full ${barClass} transition-[width] ease-linear`}
        style={{
          width: running ? "0%" : "100%",
          transitionDuration: `${duration}ms`,
        }}
      />
    </div>
  );
}

interface ScannerResultModalProps {
  result: ScanResult | null;
  failureMeta: FailureMeta | null;
  successMeta: { label: string; chip: string } | null;
  jadwalKegiatan: string;
  sasaranKegiatan: string | null;
}

export function ScannerResultModal({
  result,
  failureMeta,
  successMeta,
}: ScannerResultModalProps) {
  if (!result) return null;

  const isSuccess = result.success;

  const resultTone: Tone = isSuccess
    ? "emerald"
    : (failureMeta?.tone ?? FAILURE_FALLBACK.tone);

  const toneClasses = TONES[resultTone];

  const failureReasons =
    !isSuccess && result.type === "not_target"
      ? (result.failureReasons ?? [])
      : [];

  const participantName = result.mudamudi?.nama;

  return (
    <div
      role="status"
      aria-live="polite"
      className="absolute inset-0 z-40 flex items-center justify-center overflow-y-auto bg-gray-950/40 p-3 backdrop-blur-[2px] sm:p-4"
    >
      <div className="my-auto w-full max-w-sm overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg shadow-black/10 animate-in fade-in zoom-in-95 duration-150">
        <div className="border-b border-gray-100 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${
                isSuccess
                  ? "bg-teal-50 text-teal-700"
                  : "bg-red-50 text-red-600"
              }`}
            >
              {isSuccess ? (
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
                    d="m5 12 4 4L19 6"
                  />
                </svg>
              ) : (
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
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h3
                className={`text-ui-lg font-semibold ${
                  isSuccess ? "text-teal-700" : "text-gray-900"
                }`}
              >
                {isSuccess
                  ? "Presensi Tercatat"
                  : (failureMeta?.title ?? FAILURE_FALLBACK.title)}
              </h3>

              <p className="mt-0.5 text-ui-base text-gray-500">
                {isSuccess
                  ? "Data kehadiran berhasil disimpan."
                  : failureReasons.length > 0
                    ? "Peserta tidak memenuhi kriteria sasaran kegiatan."
                    : (failureMeta?.hint ?? FAILURE_FALLBACK.hint)}
              </p>
            </div>

            <span
              className={`shrink-0 rounded-md px-2 py-1 text-ui-sm font-semibold ${
                isSuccess
                  ? "bg-teal-50 text-teal-700"
                  : "bg-red-50 text-red-600"
              }`}
            >
              {isSuccess ? "Berhasil" : "Gagal"}
            </span>
          </div>
        </div>

        <div className="space-y-3 p-4">
          {participantName && (
            <div>
              <p className="mb-1.5 text-ui-sm font-semibold uppercase tracking-wide text-gray-400">
                Data Peserta
              </p>

              <p className="wrap-break-word text-ui-lg font-semibold text-gray-800">
                {participantName}
              </p>

              {isSuccess && (
                <p className="mt-1 text-ui-base text-gray-500">
                  {result.mudamudi.desa}
                  {result.mudamudi.kelompok
                    ? ` · ${result.mudamudi.kelompok}`
                    : ""}
                  {result.mudamudi.asal_peserta
                    ? ` · ${result.mudamudi.asal_peserta}`
                    : ""}
                </p>
              )}

              {isSuccess && successMeta && (
                <div className="mt-2">
                  <span
                    className={`inline-flex items-center rounded-md px-2 py-1 text-ui-base font-medium ${successMeta.chip}`}
                  >
                    {successMeta.label}
                  </span>
                </div>
              )}
            </div>
          )}

          {!isSuccess && failureReasons.length > 0 && (
            <div
              className={participantName ? "border-t border-gray-100 pt-3" : ""}
            >
              <p className="mb-2 text-ui-base font-semibold text-gray-700">
                Kriteria Tidak Terpenuhi
              </p>

              <ul className="space-y-2">
                {failureReasons.map((reason) => (
                  <li
                    key={reason}
                    className="flex items-center gap-2 text-ui-base text-gray-600"
                  >
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-500">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        className="h-2.5 w-2.5"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="m7 7 10 10M17 7 7 17"
                        />
                      </svg>
                    </span>

                    {TARGET_REASON_LABELS[reason]}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {!isSuccess && failureReasons.length === 0 && result.message && (
            <div
              className={participantName ? "border-t border-gray-100 pt-3" : ""}
            >
              <p className="text-ui-base leading-4 text-gray-600">
                {result.message}
              </p>

              {failureMeta?.hint && (
                <p className="mt-1.5 text-ui-base leading-4 text-gray-400">
                  {failureMeta.hint}
                </p>
              )}
            </div>
          )}

          {isSuccess && result.waktuCheckin && (
            <div className="flex items-center gap-2 border-t border-gray-100 pt-3 text-ui-base text-gray-500">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-3.5 w-3.5 text-gray-400"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 7v5l3 2"
                />
              </svg>

              <span>Waktu presensi: {formatWaktu(result.waktuCheckin)}</span>
            </div>
          )}
        </div>

        <ResultTimer
          barClass={toneClasses.bar}
          duration={getDisplayDuration(result)}
        />
      </div>
    </div>
  );
}
