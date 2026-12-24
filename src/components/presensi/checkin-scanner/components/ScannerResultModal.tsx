import { useEffect, useState } from "react";

import { Badge, CheckIcon, CloseIcon, ClockIcon } from "../../../common";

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

interface ResultTimerProps {
  barClass: string;
  duration: number;
}

export function ResultTimer({ barClass, duration }: ResultTimerProps) {
  const [running, setRunning] = useState(false);

  useEffect(() => {
    setRunning(false);

    const timeoutId = window.setTimeout(() => {
      setRunning(true);
    }, 30);

    return () => window.clearTimeout(timeoutId);
  }, [duration, barClass]);

  return (
    <div className="h-1 w-full overflow-hidden bg-main-bg" aria-hidden="true">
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

  const participant = result.mudamudi;
  const participantName = participant?.nama;

  // Kategori juga tersedia pada hasil already_present.
  const kategori = result.kategori;
  const isPanitia = kategori === "panitia";
  const sie = result.sie;

  const isAlreadyPresent = !isSuccess && result.type === "already_present";

  const showMembership = Boolean(kategori);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto px-3 pb-4 pt-4 sm:px-4 sm:pt-6">
      {/* Full-page backdrop */}
      <div
        className="fixed inset-0 bg-gray-950/10 backdrop-blur-sm animate-in fade-in duration-200"
        aria-hidden="true"
      />

      {/* Notification popup */}
      <div
        role="status"
        aria-live="polite"
        className="relative z-10 my-auto w-full max-w-sm overflow-hidden rounded-2xl border border-border-green bg-white shadow-xl shadow-black/15 animate-in fade-in slide-in-from-top-2 duration-200"
      >
        {/* Header */}
        <div className="border-b border-border-green px-4 py-3.5">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                isSuccess
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-red-50 text-red-600"
              }`}
              aria-hidden="true"
            >
              {isSuccess ? (
                <CheckIcon className="h-5 w-5" />
              ) : (
                <CloseIcon className="h-5 w-5" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h3
                className={`text-ui-lg font-semibold leading-5 ${
                  isSuccess ? "text-emerald-700" : "text-primary-text"
                }`}
              >
                {isSuccess
                  ? "Presensi Tercatat"
                  : (failureMeta?.title ?? FAILURE_FALLBACK.title)}
              </h3>

              <p className="mt-1 text-ui-sm leading-5 text-secondary-text">
                {isSuccess
                  ? "Data kehadiran berhasil disimpan."
                  : isAlreadyPresent
                    ? "Anggota ini sudah tercatat melakukan presensi."
                    : failureReasons.length > 0
                      ? "Peserta tidak memenuhi kriteria sasaran kegiatan."
                      : (failureMeta?.hint ?? FAILURE_FALLBACK.hint)}
              </p>
            </div>

            <Badge variant={isSuccess ? "success" : "danger"}>
              {isSuccess ? "Berhasil" : "Gagal"}
            </Badge>
          </div>
        </div>

        {/* Content */}
        <div className="space-y-4 p-4">
          {/* Member information */}
          {participantName && (
            <section>
              <p className="mb-1.5 text-ui-xs font-semibold uppercase tracking-wide text-secondary-text">
                Data Anggota
              </p>

              <p className="wrap-break-word text-ui-lg font-semibold leading-6 text-primary-text">
                {participantName}
              </p>

              {(isSuccess || isAlreadyPresent) && (
                <p className="mt-1 text-ui-sm leading-5 text-secondary-text">
                  {participant?.desa}
                  {participant?.kelompok ? ` · ${participant.kelompok}` : ""}
                  {!isPanitia && participant?.asal_peserta
                    ? ` · ${participant.asal_peserta}`
                    : ""}
                </p>
              )}

              {showMembership && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {isPanitia ? (
                    <>
                      <span className="inline-flex items-center rounded-lg bg-violet-50 px-2.5 py-1 text-ui-sm font-semibold text-violet-700">
                        PANITIA
                      </span>

                      {sie && (
                        <span className="inline-flex items-center rounded-lg bg-main-bg px-2.5 py-1 text-ui-sm font-medium text-primary-text">
                          Sie {sie}
                        </span>
                      )}
                    </>
                  ) : (
                    <span className="inline-flex items-center rounded-lg bg-emerald-50 px-2.5 py-1 text-ui-sm font-semibold text-emerald-700">
                      PESERTA
                    </span>
                  )}
                </div>
              )}

              {isSuccess && successMeta && (
                <div className="mt-2">
                  <span
                    className={`inline-flex items-center rounded-lg px-2.5 py-1 text-ui-sm font-medium ${successMeta.chip}`}
                  >
                    {successMeta.label}
                  </span>
                </div>
              )}
            </section>
          )}

          {/* Target failure reasons */}
          {!isSuccess && failureReasons.length > 0 && (
            <section
              className={
                participantName ? "border-t border-border-green pt-3" : ""
              }
            >
              <p className="mb-2 text-ui-sm font-semibold text-primary-text">
                Kriteria Tidak Terpenuhi
              </p>

              <ul className="space-y-2">
                {failureReasons.map((reason) => (
                  <li
                    key={reason}
                    className="flex items-center gap-2.5 text-ui-sm text-secondary-text"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-500">
                      <CloseIcon className="h-3 w-3" />
                    </span>

                    <span>{TARGET_REASON_LABELS[reason]}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* General failure message */}
          {!isSuccess && failureReasons.length === 0 && (
            <section
              className={
                participantName ? "border-t border-border-green pt-3" : ""
              }
            >
              <p className="text-ui-sm leading-5 text-primary-text">
                {result.message}
              </p>

              {failureMeta?.hint && (
                <p className="mt-1.5 text-ui-xs leading-5 text-secondary-text">
                  {failureMeta.hint}
                </p>
              )}
            </section>
          )}

          {/* Check-in time */}
          {isSuccess && result.waktuCheckin && (
            <div className="flex items-center gap-2.5 border-t border-border-green pt-3 text-ui-sm text-secondary-text">
              <ClockIcon className="h-4 w-4 shrink-0 text-secondary-text" />

              <span>
                Waktu presensi:{" "}
                <span className="font-medium text-primary-text">
                  {formatWaktu(result.waktuCheckin)}
                </span>
              </span>
            </div>
          )}
        </div>

        {/* Auto-dismiss timer */}
        <ResultTimer
          barClass={toneClasses.bar}
          duration={getDisplayDuration(result)}
        />
      </div>
    </div>
  );
}
