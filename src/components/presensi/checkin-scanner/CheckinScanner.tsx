"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { getKegiatanById } from "../../../backend/presensi/public";
import { formatRentangTanggal } from "../../../backend/kegiatan/format";
import type { CheckinScannerProps, Kegiatan, ScannerMode, Tone } from "./types";
import { CARD_CLASS, TONES, FAILURE_FALLBACK } from "./constants";
import { getFailureMeta, getStatusMeta } from "./utils";
import { useScanSound } from "./hooks/useScanSound";
import { useCheckinProcessor } from "./hooks/useCheckinProcessor";
import { PageHeader } from "./components/PageHeader";
import { KegiatanInfoCard } from "./components/KegiatanInfoCard";
import { ScannerTabs } from "./components/ScannerTabs";
import { ScannerManual } from "./components/ScannerManual";
import { ScannerAlat } from "./components/ScannerAlat";
import { ScannerResultModal } from "./components/ScannerResultModal";

export function CheckinScanner({ kegiatanId }: CheckinScannerProps) {
  const [kegiatan, setKegiatan] = useState<Kegiatan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<ScannerMode>("manual");

  const {
    soundEnabled,
    enableScanSound,
    disableScanSound,
    playScanSound,
  } = useScanSound();

  const handleToggleSound = useCallback(() => {
    if (soundEnabled) {
      disableScanSound();
    } else {
      void enableScanSound();
    }
  }, [soundEnabled, disableScanSound, enableScanSound]);

  const {
    result,
    isProcessing,
    processQR,
  } = useCheckinProcessor({
    kegiatanId,
    onPlaySound: playScanSound,
  });

  const loadKegiatan = useCallback(async () => {
    try {
      setError(null);
      const data = await getKegiatanById(kegiatanId);

      if (!data) {
        setError("Kegiatan tidak ditemukan atau telah ditutup.");
        return;
      }

      setKegiatan(data as Kegiatan);
    } catch (err) {
      console.error("[CheckinScanner] Error loading kegiatan:", err);
      setError("Gagal memuat data kegiatan.");
    }
  }, [kegiatanId]);

  useEffect(() => {
    void loadKegiatan();
  }, [loadKegiatan]);

  const jadwalKegiatan = useMemo(() => {
    if (!kegiatan) return "";
    return `${formatRentangTanggal(
      kegiatan.tanggal_mulai,
      kegiatan.tanggal_selesai,
    )}, ${kegiatan.jam_mulai.slice(0, 5)}–${kegiatan.jam_selesai.slice(0, 5)}`;
  }, [kegiatan]);

  const sasaranKegiatan = useMemo(() => {
    if (!kegiatan) return null;
    return Array.isArray(kegiatan.desa) && kegiatan.desa.length > 0
      ? kegiatan.desa.join(", ")
      : null;
  }, [kegiatan]);

  const successMeta = useMemo(() => {
    return result && result.success ? getStatusMeta(result.status) : null;
  }, [result]);

  const failureMeta = useMemo(() => {
    return result && !result.success ? getFailureMeta(result.type) : null;
  }, [result]);

  if (!kegiatan) {
    return (
      <main className="min-h-dvh bg-gray-50">
        <div className="mx-auto w-full px-4 py-5 sm:px-6 md:px-7 lg:px-8">
          <PageHeader />

          {error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-red-100 text-ui-lg font-bold text-red-600">
                  !
                </div>
                <div className="min-w-0">
                  <p className="text-ui-lg font-semibold text-red-800 sm:text-ui-lg">
                    Scanner tidak dapat digunakan
                  </p>
                  <p className="mt-1 text-ui-base leading-4 text-red-700 sm:text-ui-lg sm:leading-5">
                    {error}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className={CARD_CLASS}>
              <div className="flex items-center justify-center gap-3 px-4 py-16 text-gray-500 sm:py-20">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-200 border-t-teal-600" />
                <span className="text-ui-base sm:text-ui-lg">
                  Memuat kegiatan...
                </span>
              </div>
            </div>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-gray-50">
      <div className="mx-auto w-full px-4 py-5 sm:px-6 md:px-7 lg:px-8">
        <PageHeader />

        <div className="space-y-4">
          {/* Ringkasan informasi kegiatan */}
          <KegiatanInfoCard kegiatan={kegiatan} />

          {/* Scanner Section with Tabs */}
          <section className={`overflow-hidden ${CARD_CLASS} relative`}>
            {/* Tabs Header */}
            <ScannerTabs
              activeMode={mode}
              onModeChange={(newMode) => setMode(newMode)}
              disabled={isProcessing}
            />

            {/* Mode Content */}
            {mode === "manual" ? (
              <ScannerManual
                onScan={async (text) => {
                  await processQR(text);
                }}
                isProcessing={isProcessing}
                soundEnabled={soundEnabled}
                onToggleSound={handleToggleSound}
                kegiatanReady={Boolean(kegiatan)}
                scannerError={error}
                onRetry={loadKegiatan}
              />
            ) : (
              <ScannerAlat
                onScan={async (text) => {
                  return await processQR(text);
                }}
                isProcessing={isProcessing}
                soundEnabled={soundEnabled}
                onToggleSound={handleToggleSound}
                kegiatanReady={Boolean(kegiatan)}
              />
            )}

            {/* Shared Scan Result Overlay */}
            <ScannerResultModal
              result={result}
              failureMeta={failureMeta}
              successMeta={successMeta}
              jadwalKegiatan={jadwalKegiatan}
              sasaranKegiatan={sasaranKegiatan}
            />
          </section>
        </div>
      </div>
    </main>
  );
}

export default CheckinScanner;
