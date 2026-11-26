import React, { useEffect, useState } from "react";
import type { FailureMeta, ScanResult, TargetFailureReason, Tone } from "../types";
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
    const id = window.setTimeout(() => setRunning(true), 30);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <div className="h-0.5 w-full bg-gray-100">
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

export function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="shrink-0 text-[10px] text-gray-400">{label}</dt>
      <dd className="min-w-0 text-right text-[11px] font-medium text-gray-700">
        {value}
      </dd>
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
  jadwalKegiatan,
  sasaranKegiatan,
}: ScannerResultModalProps) {
  if (!result) return null;

  const resultTone: Tone = result.success
    ? "emerald"
    : failureMeta?.tone ?? FAILURE_FALLBACK.tone;

  const toneClasses = TONES[resultTone];
  const failureType = !result.success ? result.type : null;
  const showJadwal = failureType === "kegiatan_inactive" || failureType === "not_target";
  const showSasaran = failureType === "not_target" && sasaranKegiatan;

  return (
    <div
      role="status"
      aria-live="polite"
      className="absolute inset-0 flex items-center justify-center overflow-y-auto bg-gray-950/70 p-3 backdrop-blur-[2px] sm:p-4 z-40"
    >
      <div className="my-auto w-full max-w-sm overflow-hidden rounded-xl bg-white text-center shadow-lg animate-in zoom-in-95 duration-150">
        <div className={`h-1 w-full ${toneClasses.bar}`} />

        <div className="p-4 sm:p-5">
          <div
            className={`mx-auto flex h-11 w-11 items-center justify-center rounded-full ${toneClasses.iconBg}`}
          >
            {result.success ? (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                className={`h-5 w-5 ${toneClasses.icon}`}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5 13l4 4L19 7"
                />
              </svg>
            ) : (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className={`h-5 w-5 ${toneClasses.icon}`}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            )}
          </div>

          <p className={`mt-3 text-xs font-semibold ${toneClasses.label}`}>
            {result.success
              ? "Presensi Tercatat"
              : failureMeta?.title ?? FAILURE_FALLBACK.title}
          </p>

          {result.success ? (
            <>
              <p className="mt-1 text-sm font-semibold leading-5 text-gray-900">
                {result.mudamudi.nama}
              </p>

              <p className="mt-0.5 text-[11px] text-gray-500">
                {result.mudamudi.desa}
                {result.mudamudi.kelompok ? ` · ${result.mudamudi.kelompok}` : ""}
              </p>

              {successMeta && (
                <div className="mt-3 flex justify-center">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium ${successMeta.chip}`}
                  >
                    {successMeta.label}
                  </span>
                </div>
              )}

              {result.waktuCheckin && (
                <p className="mt-2 text-[10px] tabular-nums text-gray-400">
                  {formatWaktu(result.waktuCheckin)}
                </p>
              )}
            </>
          ) : (
            <>
              {failureType === "not_target" &&
              result.failureReasons &&
              result.failureReasons.length > 0 ? (
                <div className="mt-2 space-y-1.5">
                  {result.mudamudi?.nama && (
                    <p className="text-xs font-semibold text-gray-900">
                      {result.mudamudi.nama}
                    </p>
                  )}
                  <p className="text-[11px] font-medium leading-4 text-gray-700">
                    {result.failureReasons.length === 1
                      ? TARGET_REASON_LABELS[result.failureReasons[0]]
                      : "Peserta tidak memenuhi kriteria sasaran berikut:"}
                  </p>
                  {result.failureReasons.length > 1 && (
                    <ul className="mx-auto inline-block list-disc space-y-0.5 pl-4 text-left text-[11px] font-medium text-amber-700">
                      {result.failureReasons.map((reason) => (
                        <li key={reason}>{TARGET_REASON_LABELS[reason]}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : (
                <>
                  {result.message && (
                    <p className="mt-2 text-[11px] font-medium leading-5 text-gray-700">
                      {result.message}
                    </p>
                  )}

                  <p className="mt-1.5 text-[11px] leading-5 text-gray-500">
                    {failureMeta?.hint ?? FAILURE_FALLBACK.hint}
                  </p>
                </>
              )}

              {(result.mudamudi || showJadwal || showSasaran) && (
                <dl className="mt-3 space-y-1.5 rounded-lg bg-gray-50 px-3 py-2.5 text-left">
                  {result.mudamudi && (
                    <DetailRow
                      label="Desa peserta"
                      value={result.mudamudi.desa || "-"}
                    />
                  )}

                  {result.mudamudi && (
                    <DetailRow
                      label="Kelompok"
                      value={result.mudamudi.kelompok || "-"}
                    />
                  )}

                  {showSasaran && (
                    <DetailRow
                      label="Sasaran kegiatan"
                      value={sasaranKegiatan ?? "-"}
                    />
                  )}

                  {showJadwal && (
                    <DetailRow
                      label="Jadwal kegiatan"
                      value={jadwalKegiatan}
                    />
                  )}
                </dl>
              )}
            </>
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
