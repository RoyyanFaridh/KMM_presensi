
import React, { useEffect, useState } from "react";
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
    : failureMeta?.tone ?? FAILURE_FALLBACK.tone;

  const toneClasses = TONES[resultTone];

  const failureReasons =
    !isSuccess && result.type === "not_target"
      ? result.failureReasons ?? []
      : [];

  const participantName = result.mudamudi?.nama;

  return (
    <div
      role="status"
      aria-live="polite"
      className="absolute inset-0 z-40 flex items-center justify-center overflow-y-auto bg-gray-950/65 p-4 backdrop-blur-sm"
    >
      <div className="my-auto w-full max-w-sm overflow-hidden rounded-2xl border border-white/70 bg-white shadow-2xl shadow-black/20 animate-in zoom-in-95 fade-in duration-200">
        <div className="p-5 sm:p-6">
          <div className="flex flex-col items-center text-center">
            <div
              className={`flex h-16 w-16 items-center justify-center rounded-2xl ${isSuccess
                  ? "bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60"
                  : "bg-amber-50 text-amber-600 ring-8 ring-amber-50/60"
                }`}
            >
              {isSuccess ? (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="h-8 w-8"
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
                  strokeWidth="2"
                  className="h-8 w-8"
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

            <span
              className={`mt-5 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] ${isSuccess
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-700"
                }`}
            >
              {isSuccess ? "Berhasil" : "Tidak berhasil"}
            </span>

            <h3
              className={`mt-2 text-lg font-bold tracking-tight ${isSuccess ? "text-emerald-700" : "text-gray-900"
                }`}
            >
              {isSuccess
                ? "Presensi Tercatat"
                : failureMeta?.title ?? FAILURE_FALLBACK.title}
            </h3>

            <p className="mt-1 max-w-[260px] text-xs leading-5 text-gray-500">
              {isSuccess
                ? "Data kehadiran berhasil dicatat ke dalam sistem."
                : failureReasons.length > 0
                  ? "Peserta tidak memenuhi kriteria sasaran kegiatan."
                  : failureMeta?.hint ?? FAILURE_FALLBACK.hint}
            </p>
          </div>

          {participantName && (
            <div className="mt-6 rounded-xl border border-gray-100 bg-gray-50/80 p-4">
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${isSuccess
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-white text-gray-500 shadow-sm"
                    }`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="h-5 w-5"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M20 21a8 8 0 0 0-16 0m8-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"
                    />
                  </svg>
                </div>

                <div className="min-w-0 flex-1 pt-0.5">
                  <p className="break-words text-sm font-bold leading-5 text-gray-900">
                    {participantName}
                  </p>

                  {isSuccess && (
                    <p className="mt-1 text-xs text-gray-500">
                      {result.mudamudi.desa}
                      {result.mudamudi.kelompok
                        ? ` · ${result.mudamudi.kelompok}`
                        : ""}
                    </p>
                  )}
                </div>
              </div>

              {isSuccess && successMeta && (
                <div className="mt-3 border-t border-gray-200/80 pt-3">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${successMeta.chip}`}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="h-3.5 w-3.5"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="m5 12 4 4L19 6"
                      />
                    </svg>
                    {successMeta.label}
                  </span>
                </div>
              )}
            </div>
          )}

          {!isSuccess && failureReasons.length > 0 && (
            <div className="mt-4 rounded-xl border border-amber-100 bg-amber-50/60 p-4">
              <div className="mb-3 flex items-center gap-2">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-4 w-4 text-amber-600"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 9v4m0 4h.01M10.3 3.9 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3l-7.5-13.1a2 2 0 0 0-3.4 0Z"
                  />
                </svg>

                <p className="text-xs font-bold text-amber-900">
                  Kriteria tidak terpenuhi
                </p>
              </div>

              <ul className="space-y-2.5">
                {failureReasons.map((reason) => (
                  <li
                    key={reason}
                    className="flex items-center gap-2.5 text-xs font-medium text-gray-700"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-amber-600 shadow-sm">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        className="h-3 w-3"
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
            <div className="mt-4 rounded-xl border border-gray-100 bg-gray-50 p-4">
              <p className="text-xs leading-5 text-gray-700">
                {result.message}
              </p>

              {failureMeta?.hint && (
                <p className="mt-2 border-t border-gray-200 pt-2 text-[11px] leading-5 text-gray-500">
                  {failureMeta.hint}
                </p>
              )}
            </div>
          )}

          {isSuccess && result.waktuCheckin && (
            <div className="mt-4 flex items-center justify-center gap-2 text-[11px] text-gray-400">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-3.5 w-3.5"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 7v5l3 2"
                />
              </svg>
              {formatWaktu(result.waktuCheckin)}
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
