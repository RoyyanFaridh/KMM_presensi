"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";

import { PageContainer, EmptyState } from "../../../components/common";

import { getKegiatanById } from "../../../backend/presensi/public";
import { formatRentangTanggal } from "../../../backend/kegiatan/format";

import type { CheckinScannerProps, Kegiatan, ScannerMode } from "./types";

import { CARD_CLASS } from "./constants";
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

  const { soundEnabled, enableScanSound, disableScanSound, playScanSound } =
    useScanSound();

  const { result, isProcessing, processQR } = useCheckinProcessor({
    kegiatanId,
    onPlaySound: playScanSound,
  });

  const handleToggleSound = useCallback(() => {
    if (soundEnabled) {
      disableScanSound();
      return;
    }

    void enableScanSound();
  }, [soundEnabled, disableScanSound, enableScanSound]);

  const loadKegiatan = useCallback(async () => {
    try {
      setError(null);

      const data = await getKegiatanById(kegiatanId);

      if (!data) {
        setKegiatan(null);
        setError("Kegiatan tidak ditemukan atau telah ditutup.");
        return;
      }

      setKegiatan(data as Kegiatan);
    } catch (err) {
      console.error("[CheckinScanner] Error loading kegiatan:", err);
      setKegiatan(null);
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
    if (!result?.success) return null;

    return getStatusMeta(result.status);
  }, [result]);

  const failureMeta = useMemo(() => {
    if (!result || result.success) return null;

    return getFailureMeta(result.type);
  }, [result]);

  return (
    <main className="min-h-dvh bg-main-bg">
      <PageContainer className="gap-4">
        <PageHeader />

        {!kegiatan ? (
          error ? (
            <EmptyState
              title="Scanner tidak dapat digunakan"
              description={error}
              className="py-12"
            />
          ) : (
            <section
              className={`${CARD_CLASS} flex items-center justify-center`}
              aria-live="polite"
              aria-busy="true"
            >
              <div className="flex items-center gap-3 px-4 py-16 text-secondary-text sm:py-20">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-border-green border-t-primary-green" />
                <span className="text-ui-sm font-medium">
                  Memuat kegiatan...
                </span>
              </div>
            </section>
          )
        ) : (
          <div className="space-y-4">
            <KegiatanInfoCard kegiatan={kegiatan} />

            <section className={`relative overflow-hidden ${CARD_CLASS}`}>
              <ScannerTabs
                activeMode={mode}
                onModeChange={setMode}
                disabled={isProcessing}
              />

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

              <ScannerResultModal
                result={result}
                failureMeta={failureMeta}
                successMeta={successMeta}
                jadwalKegiatan={jadwalKegiatan}
                sasaranKegiatan={sasaranKegiatan}
              />
            </section>
          </div>
        )}
      </PageContainer>
    </main>
  );
}

export default CheckinScanner;
