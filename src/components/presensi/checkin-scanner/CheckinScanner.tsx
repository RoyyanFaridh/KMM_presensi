
"use client";

import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";

import { PageContainer, EmptyState, Button } from "../../../components/common";

import { getKegiatanById } from "../../../backend/presensi/public";
import {
  getMonitoringPresensi,
  updatePresensiStatus,
} from "../../../backend/presensi/actions";

import { formatRentangTanggal } from "../../../backend/kegiatan/format";

import type { CheckinScannerProps, Kegiatan, ScannerMode } from "./types";

import type {
  MonitoringPeserta,
  MonitoringPresensi,
  PresensiStatus,
} from "../../../backend/presensi/types";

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

import ScannerMonitoringTable from "../../../components/presensi/monitoring/ScannerMonitoringTable";
import MonitoringDetailModal from "../../../components/presensi/monitoring/MonitoringDetailModal";
import MonitoringEditModal from "../../../components/presensi/monitoring/MonitoringEditModal";

type MonitoringResult =
  | {
      data: MonitoringPresensi | null;
      error: string;
    }
  | {
      data: MonitoringPresensi;
      error?: never;
    };

function calculateTotals(peserta: MonitoringPeserta[]) {
  const totals = {
    totalHadir: 0,
    totalTerlambat: 0,
    totalIzin: 0,
    totalSakit: 0,
    totalAlpa: 0,
    totalBelumHadir: 0,
  };

  for (const item of peserta) {
    switch (
      String(item.status ?? "")
        .trim()
        .toLowerCase()
    ) {
      case "hadir":
        totals.totalHadir++;
        break;
      case "terlambat":
        totals.totalTerlambat++;
        break;
      case "izin":
        totals.totalIzin++;
        break;
      case "sakit":
        totals.totalSakit++;
        break;
      case "alpa":
        totals.totalAlpa++;
        break;
      default:
        totals.totalBelumHadir++;
        break;
    }
  }

  return totals;
}

export function CheckinScanner({ kegiatanId }: CheckinScannerProps) {
  const [kegiatan, setKegiatan] = useState<Kegiatan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<ScannerMode>("manual");

  const [monitoringData, setMonitoringData] =
    useState<MonitoringPresensi | null>(null);
  const [monitoringLoading, setMonitoringLoading] = useState(false);
  const [monitoringError, setMonitoringError] = useState("");

  const [detailPeserta, setDetailPeserta] = useState<MonitoringPeserta | null>(
    null,
  );
  const [editPeserta, setEditPeserta] = useState<MonitoringPeserta | null>(
    null,
  );

  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");

  const monitoringRequestRef = useRef(0);
  const mountedRef = useRef(true);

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

      if (!mountedRef.current) return;

      if (!data) {
        setKegiatan(null);
        setError("Kegiatan tidak ditemukan atau telah ditutup.");
        return;
      }

      setKegiatan(data as Kegiatan);
    } catch (err) {
      if (!mountedRef.current) return;

      console.error("[CheckinScanner] Error loading kegiatan:", err);
      setKegiatan(null);
      setError("Gagal memuat data kegiatan.");
    }
  }, [kegiatanId]);

  const loadMonitoring = useCallback(async () => {
    const requestId = ++monitoringRequestRef.current;

    setMonitoringLoading(true);
    setMonitoringError("");

    try {
      const response = (await getMonitoringPresensi(
        kegiatanId,
      )) as MonitoringResult;

      if (
        !mountedRef.current ||
        requestId !== monitoringRequestRef.current
      ) {
        return;
      }

      if ("error" in response && response.error) {
        setMonitoringError(response.error);
        return;
      }

      if (!response.data) {
        setMonitoringError("Data monitoring tidak ditemukan.");
        return;
      }

      setMonitoringData(response.data);
    } catch (err) {
      if (
        !mountedRef.current ||
        requestId !== monitoringRequestRef.current
      ) {
        return;
      }

      console.error("[CheckinScanner] Error loading monitoring:", err);
      setMonitoringError("Gagal memuat data monitoring.");
    } finally {
      if (
        mountedRef.current &&
        requestId === monitoringRequestRef.current
      ) {
        setMonitoringLoading(false);
      }
    }
  }, [kegiatanId]);

  /**
   * Proses scan dan perbarui monitoring hanya jika presensi berhasil.
   */
  const handleProcessScan = useCallback(
    async (text: string): Promise<boolean> => {
      const success = await processQR(text);

      if (success && mountedRef.current) {
        void loadMonitoring();
      }

      return success;
    },
    [processQR, loadMonitoring],
  );

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      monitoringRequestRef.current++;
    };
  }, []);

  useEffect(() => {
    void loadKegiatan();
  }, [loadKegiatan]);

  useEffect(() => {
    setMonitoringData(null);
    setMonitoringError("");

    void loadMonitoring();

    return () => {
      monitoringRequestRef.current++;
    };
  }, [loadMonitoring]);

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

  const handleOpenDetail = useCallback((peserta: MonitoringPeserta) => {
    setDetailPeserta(peserta);
  }, []);

  const handleOpenEdit = useCallback((peserta: MonitoringPeserta) => {
    setEditError("");
    setEditPeserta(peserta);
  }, []);

  const handleCloseEdit = useCallback(() => {
    if (editLoading) return;

    setEditPeserta(null);
    setEditError("");
  }, [editLoading]);

  const handleSaveStatus = useCallback(
    async (status: PresensiStatus, keterangan: string) => {
      if (!editPeserta || editLoading) return;

      setEditLoading(true);
      setEditError("");

      try {
        const response = await updatePresensiStatus({
          presensiId: editPeserta.presensi_id,
          kegiatanId,
          mudamudiId: editPeserta.mudamudi_id,
          status,
          keterangan,
        });

        if (!mountedRef.current) return;

        if (!response.success) {
          setEditError(response.error || "Data presensi gagal diperbarui.");
          return;
        }

        if (!response.data) {
          setEditError("Hasil pembaruan data presensi tidak tersedia.");
          return;
        }

        const updated = response.data;

        setMonitoringData((current) => {
          if (!current) return current;

          const peserta = current.peserta.map((item) =>
            item.mudamudi_id === updated.mudamudiId
              ? {
                  ...item,
                  presensi_id: updated.presensiId,
                  status: updated.status,
                  waktu_checkin: updated.waktuCheckin,
                  metode: updated.metode,
                  keterangan: updated.keterangan,
                }
              : item,
          );

          return {
            ...current,
            peserta,
            totalPeserta: peserta.length,
            ...calculateTotals(peserta),
          };
        });

        setEditPeserta(null);
        setEditError("");
      } catch (err) {
        if (!mountedRef.current) return;

        console.error(
          "[CheckinScanner] Error updating attendance status:",
          err,
        );
        setEditError("Terjadi kesalahan saat memperbarui data presensi.");
      } finally {
        if (mountedRef.current) {
          setEditLoading(false);
        }
      }
    },
    [editPeserta, editLoading, kegiatanId],
  );

  return (
    <main className="min-h-dvh bg-main-bg xl:h-dvh xl:overflow-hidden">
      <PageContainer
        fullHeight
        className="gap-3 pb-4 xl:flex xl:flex-col xl:overflow-hidden"
      >
        <div className="shrink-0">
          <PageHeader />
        </div>

        {!kegiatan ? (
          error ? (
            <div className="xl:min-h-0 xl:flex-1 xl:overflow-y-auto">
              <EmptyState
                title="Scanner tidak dapat digunakan"
                description={error}
                className="py-12"
              />
            </div>
          ) : (
            <section
              className={`${CARD_CLASS} flex items-center justify-center xl:min-h-0 xl:flex-1`}
              aria-live="polite"
              aria-busy="true"
            >
              <div className="flex items-center gap-3 px-4 py-16 text-secondary-text">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-border-green border-t-primary-green" />
                <span className="text-ui-sm font-medium">
                  Memuat kegiatan...
                </span>
              </div>
            </section>
          )
        ) : (
          <>
            <div className="shrink-0">
              <KegiatanInfoCard kegiatan={kegiatan} />
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-3 xl:min-h-0 xl:flex-1 xl:grid-cols-5 xl:overflow-hidden">
              {/* Scanner - 3/5 */}
              <div className="min-w-0 xl:col-span-3 xl:min-h-0">
                <section
                  className={`relative min-w-0 overflow-hidden ${CARD_CLASS} xl:flex xl:h-full xl:min-h-0 xl:flex-col`}
                >
                  <div className="shrink-0">
                    <ScannerTabs
                      activeMode={mode}
                      onModeChange={setMode}
                      disabled={isProcessing}
                    />
                  </div>

                  <div className="xl:min-h-0 xl:flex-1 xl:overflow-y-auto">
                    {mode === "manual" ? (
                      <ScannerManual
                        onScan={handleProcessScan}
                        isProcessing={isProcessing}
                        soundEnabled={soundEnabled}
                        onToggleSound={handleToggleSound}
                        kegiatanReady={Boolean(kegiatan)}
                        scannerError={error}
                        onRetry={loadKegiatan}
                      />
                    ) : (
                      <ScannerAlat
                        onScan={handleProcessScan}
                        isProcessing={isProcessing}
                        soundEnabled={soundEnabled}
                        onToggleSound={handleToggleSound}
                        kegiatanReady={Boolean(kegiatan)}
                      />
                    )}
                  </div>

                  <ScannerResultModal
                    result={result}
                    failureMeta={failureMeta}
                    successMeta={successMeta}
                    jadwalKegiatan={jadwalKegiatan}
                    sasaranKegiatan={sasaranKegiatan}
                  />
                </section>
              </div>

              {/* Monitoring - 2/5 */}
              <aside className="min-w-0 xl:col-span-2 xl:flex xl:min-h-0 xl:flex-col xl:overflow-hidden">
                {monitoringError && !monitoringData ? (
                  <section className="rounded-xl border border-border-green bg-card-bg p-4 xl:shrink-0">
                    <p className="text-ui-sm font-semibold text-primary-text">
                      Monitoring tidak tersedia
                    </p>

                    <p className="mt-1 text-ui-xs text-secondary-text">
                      {monitoringError}
                    </p>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void loadMonitoring()}
                      className="mt-3"
                    >
                      Coba Lagi
                    </Button>
                  </section>
                ) : monitoringData ? (
                  <div className="relative min-w-0 xl:flex xl:min-h-0 xl:flex-1 xl:flex-col xl:overflow-hidden">
                    {monitoringLoading && (
                      <div className="absolute right-2 top-2 z-20 flex items-center gap-1.5 rounded-full border border-border-green bg-card-bg/95 px-2 py-1 shadow-sm">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary-green" />

                        <span className="text-ui-xs text-secondary-text">
                          Memperbarui
                        </span>
                      </div>
                    )}

                    <ScannerMonitoringTable
                      peserta={monitoringData.peserta}
                      onDetail={handleOpenDetail}
                      onEdit={handleOpenEdit}
                    />
                  </div>
                ) : (
                  <section
                    className="flex min-h-48 min-w-0 items-center justify-center rounded-xl border border-border-green bg-card-bg p-4 xl:min-h-0 xl:flex-1"
                    aria-live="polite"
                    aria-busy="true"
                  >
                    <div className="flex items-center gap-2 text-secondary-text">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-border-green border-t-primary-green" />

                      <span className="text-ui-xs font-medium">
                        Memuat monitoring...
                      </span>
                    </div>
                  </section>
                )}
              </aside>
            </div>
          </>
        )}
      </PageContainer>

      <MonitoringDetailModal
        peserta={detailPeserta}
        onClose={() => setDetailPeserta(null)}
      />

      <MonitoringEditModal
        peserta={editPeserta}
        loading={editLoading}
        error={editError}
        onClose={handleCloseEdit}
        onSave={handleSaveStatus}
      />
    </main>
  );
}

export default CheckinScanner;
