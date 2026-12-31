"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";

import { PageContainer, EmptyState } from "../../../components/common";

import { getKegiatanById } from "../../../backend/presensi/public";

import { formatRentangTanggal } from "../../../backend/kegiatan/format";

import type { CheckinScannerProps, Kegiatan, ScannerMode } from "./types";

import type { KegiatanSesi } from "../../../backend/presensi/types";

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

type KegiatanWithSesi = Kegiatan & {
  sesi?: KegiatanSesi[];
};

type PresensiMode = "hadir" | "izin";
type SesiSelectionMode = "otomatis" | "manual";
type SesiStatus =
  | "belum_dimulai"
  | "presensi_dibuka"
  | "berlangsung"
  | "selesai";

const SCAN_EARLY_MINUTES = 30;

function getSesiStatus(sesi: KegiatanSesi, now: number): SesiStatus {
  const start = new Date(sesi.mulai_at).getTime();
  const end = new Date(sesi.selesai_at).getTime();

  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return "belum_dimulai";
  }

  const scanStart = start - SCAN_EARLY_MINUTES * 60 * 1000;

  if (now < scanStart) return "belum_dimulai";
  if (now < start) return "presensi_dibuka";
  if (now > end) return "selesai";

  return "berlangsung";
}

function isSesiScanWindowOpen(sesi: KegiatanSesi, now: number): boolean {
  const start = new Date(sesi.mulai_at).getTime();
  const end = new Date(sesi.selesai_at).getTime();

  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return false;
  }

  const scanStart = start - SCAN_EARLY_MINUTES * 60 * 1000;

  return now >= scanStart && now <= end;
}

function getAutomaticSesiId(sesi: KegiatanSesi[], now: number): number | null {
  if (sesi.length === 0) return null;

  const availableSesi = sesi.find((item) => isSesiScanWindowOpen(item, now));

  if (availableSesi) return availableSesi.id;

  const upcomingSesi = sesi.find(
    (item) => getSesiStatus(item, now) === "belum_dimulai",
  );

  if (upcomingSesi) return upcomingSesi.id;

  return sesi[sesi.length - 1].id;
}

function formatSesiDateTime(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getActivityWindow(kegiatan: Kegiatan) {
  const start = new Date(
    `${kegiatan.tanggal_mulai}T${kegiatan.jam_mulai}`,
  ).getTime();

  const end = new Date(
    `${kegiatan.tanggal_selesai}T${kegiatan.jam_selesai}`,
  ).getTime();

  const scanStart = start - SCAN_EARLY_MINUTES * 60 * 1000;

  return { start, scanStart, end };
}

function getWindowStatus(
  start: number,
  scanStart: number,
  end: number,
  now: number,
): SesiStatus {
  if (
    !Number.isFinite(start) ||
    !Number.isFinite(scanStart) ||
    !Number.isFinite(end) ||
    end <= start
  ) {
    return "belum_dimulai";
  }

  if (now < scanStart) return "belum_dimulai";
  if (now < start) return "presensi_dibuka";
  if (now > end) return "selesai";

  return "berlangsung";
}

function getStatusLabel(status: SesiStatus) {
  switch (status) {
    case "presensi_dibuka":
      return "Presensi dibuka";
    case "berlangsung":
      return "Sedang berlangsung";
    case "selesai":
      return "Selesai";
    default:
      return "Belum dibuka";
  }
}

function getStatusStyle(status: SesiStatus) {
  switch (status) {
    case "berlangsung":
      return "border-primary-green bg-light-green text-primary-green";
    case "presensi_dibuka":
      return "border-blue-200 bg-blue-50 text-blue-700";
    case "selesai":
      return "border-border-green bg-main-bg text-secondary-text";
    default:
      return "border-amber-200 bg-amber-50 text-amber-800";
  }
}

export function CheckinScanner({ kegiatanId }: CheckinScannerProps) {
  const [kegiatan, setKegiatan] = useState<KegiatanWithSesi | null>(null);
  const [selectedSesiId, setSelectedSesiId] = useState<number | null>(null);
  const [selectionMode, setSelectionMode] =
    useState<SesiSelectionMode>("otomatis");
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<ScannerMode>("manual");
  const [presensiMode, setPresensiMode] = useState<PresensiMode>("hadir");
  const [isLoading, setIsLoading] = useState(true);
  const [now, setNow] = useState(() => Date.now());

  const { soundEnabled, enableScanSound, disableScanSound, playScanSound } =
    useScanSound();

  const sesiKegiatan = useMemo(() => {
    if (!kegiatan?.sesi) return [];

    return [...kegiatan.sesi].sort((a, b) => a.urutan - b.urutan);
  }, [kegiatan]);

  const selectedSesi = useMemo(
    () => sesiKegiatan.find((item) => item.id === selectedSesiId) ?? null,
    [sesiKegiatan, selectedSesiId],
  );

  const selectedSesiStatus = useMemo(
    () => (selectedSesi ? getSesiStatus(selectedSesi, now) : null),
    [selectedSesi, now],
  );

  const sesiDenganStatus = useMemo(
    () =>
      sesiKegiatan.map((item) => ({
        ...item,
        status: getStatusLabel(getSesiStatus(item, now)),
      })),
    [sesiKegiatan, now],
  );

  const kegiatanWindow = useMemo(
    () => (kegiatan ? getActivityWindow(kegiatan) : null),
    [kegiatan],
  );

  const kegiatanStatus = useMemo(() => {
    if (!kegiatanWindow) return "belum_dimulai";

    return getWindowStatus(
      kegiatanWindow.start,
      kegiatanWindow.scanStart,
      kegiatanWindow.end,
      now,
    );
  }, [kegiatanWindow, now]);

  const isPresensiWindowOpen =
    sesiKegiatan.length > 0
      ? Boolean(selectedSesi && isSesiScanWindowOpen(selectedSesi, now))
      : kegiatanStatus === "presensi_dibuka" ||
        kegiatanStatus === "berlangsung";

  const kegiatanReady =
    Boolean(kegiatan) && (sesiKegiatan.length === 0 || selectedSesiId !== null);

  const { result, isProcessing, processQR } = useCheckinProcessor({
    kegiatanId,
    kegiatanSesiId: selectedSesiId,
    presensiMode,
    onPlaySound: playScanSound,
  });

  const handleToggleSound = useCallback(() => {
    if (soundEnabled) {
      disableScanSound();
      return;
    }

    void enableScanSound();
  }, [soundEnabled, disableScanSound, enableScanSound]);

  const handleSelectPresensiMode = useCallback(
    (value: PresensiMode) => {
      if (isProcessing) return;

      setPresensiMode(value);
    },
    [isProcessing],
  );

  const loadKegiatan = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const data = await getKegiatanById(kegiatanId);

      if (!data) {
        setKegiatan(null);
        setSelectedSesiId(null);
        setError("Kegiatan tidak ditemukan atau kamu tidak memiliki akses.");
        return;
      }

      const kegiatanData = data as KegiatanWithSesi;
      const sesi = Array.isArray(kegiatanData.sesi)
        ? [...kegiatanData.sesi].sort((a, b) => a.urutan - b.urutan)
        : [];

      setKegiatan(kegiatanData);
      setSelectedSesiId(getAutomaticSesiId(sesi, Date.now()));
      setSelectionMode("otomatis");
    } catch (err) {
      console.error("[CheckinScanner] Error loading kegiatan:", err);
      setKegiatan(null);
      setSelectedSesiId(null);
      setError("Gagal memuat data kegiatan.");
    } finally {
      setIsLoading(false);
    }
  }, [kegiatanId]);

  const handleSelectSesi = useCallback(
    (value: string) => {
      if (isProcessing) return;

      setSelectedSesiId(value ? Number(value) : null);
    },
    [isProcessing],
  );

  const handleSelectionModeChange = useCallback(
    (value: SesiSelectionMode) => {
      if (isProcessing) return;

      setSelectionMode(value);

      if (value === "otomatis") {
        setSelectedSesiId(getAutomaticSesiId(sesiKegiatan, Date.now()));
      }
    },
    [isProcessing, sesiKegiatan],
  );

  const handleProcessScan = useCallback(
    async (text: string): Promise<boolean> => {
      if (!isPresensiWindowOpen || isProcessing) {
        return false;
      }

      return processQR(text);
    },
    [isPresensiWindowOpen, isProcessing, processQR],
  );

  useEffect(() => {
    void loadKegiatan();
  }, [loadKegiatan]);

  useEffect(() => {
    const interval = setInterval(() => {
      const currentTime = Date.now();

      setNow(currentTime);

      if (
        selectionMode === "otomatis" &&
        sesiKegiatan.length > 0 &&
        !isProcessing
      ) {
        const automaticSesiId = getAutomaticSesiId(sesiKegiatan, currentTime);

        setSelectedSesiId((currentId) =>
          currentId === automaticSesiId ? currentId : automaticSesiId,
        );
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [selectionMode, sesiKegiatan, isProcessing]);

  const jadwalKegiatan = useMemo(() => {
    if (!kegiatan) return "";

    if (selectedSesi) {
      return `${selectedSesi.nama_sesi}, ${formatSesiDateTime(
        selectedSesi.mulai_at,
      )}–${formatSesiDateTime(selectedSesi.selesai_at)}`;
    }

    return `${formatRentangTanggal(
      kegiatan.tanggal_mulai,
      kegiatan.tanggal_selesai,
    )}, ${kegiatan.jam_mulai.slice(0, 5)}–${kegiatan.jam_selesai.slice(0, 5)}`;
  }, [kegiatan, selectedSesi]);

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

  const statusPresensi =
    sesiKegiatan.length > 0 ? selectedSesiStatus : kegiatanStatus;

  const statusMessage = (() => {
    if (!kegiatanReady) {
      return "Pilih sesi terlebih dahulu untuk menyiapkan scanner.";
    }

    if (statusPresensi === "belum_dimulai") {
      return "Presensi belum dibuka. Scanner tetap bisa disiapkan, tetapi QR belum dapat diproses.";
    }

    if (statusPresensi === "presensi_dibuka") {
      return "Presensi sudah dibuka. QR dapat dipindai 30 menit sebelum sesi dimulai.";
    }

    if (statusPresensi === "selesai") {
      return "Sesi sudah berakhir. Pencatatan presensi untuk sesi ini telah ditutup.";
    }

    return "Sesi sedang berlangsung. Presensi dapat dilakukan.";
  })();

  return (
    <main className="min-h-dvh bg-main-bg xl:h-dvh xl:overflow-hidden">
      <PageContainer
        fullHeight
        className="gap-3 pb-4 xl:flex xl:flex-col xl:overflow-hidden"
      >
        <div className="shrink-0">
          <PageHeader />
        </div>

        {isLoading ? (
          <section
            className={`${CARD_CLASS} flex items-center justify-center xl:min-h-0 xl:flex-1`}
            aria-live="polite"
            aria-busy="true"
          >
            <div className="flex items-center gap-3 px-4 py-16 text-secondary-text">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-border-green border-t-primary-green" />
              <span className="text-ui-sm font-medium">Memuat kegiatan...</span>
            </div>
          </section>
        ) : !kegiatan ? (
          <div className="xl:min-h-0 xl:flex-1 xl:overflow-y-auto">
            <EmptyState
              title="Scanner tidak dapat digunakan"
              description={
                error ||
                "Kegiatan tidak ditemukan atau kamu tidak memiliki akses."
              }
              className="py-12"
            />
          </div>
        ) : (
          <>
            <div className="shrink-0">
              <KegiatanInfoCard kegiatan={kegiatan} />
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-3 xl:min-h-0 xl:flex-1 xl:grid-cols-5 xl:overflow-hidden">
              <section
                className={`relative min-w-0 overflow-hidden ${CARD_CLASS} xl:col-span-4 xl:flex xl:min-h-0 xl:flex-col`}
              >
                <div className="shrink-0">
                  <ScannerTabs
                    activeMode={mode}
                    onModeChange={setMode}
                    disabled={isProcessing || !kegiatanReady}
                  />
                </div>

                <div className="min-h-80 xl:min-h-0 xl:flex-1 xl:overflow-y-auto">
                  {mode === "manual" ? (
                    <ScannerManual
                      onScan={handleProcessScan}
                      isProcessing={isProcessing}
                      soundEnabled={soundEnabled}
                      onToggleSound={handleToggleSound}
                      kegiatanReady={kegiatanReady}
                      scannerError={error}
                      onRetry={loadKegiatan}
                    />
                  ) : (
                    <ScannerAlat
                      onScan={processQR}
                      result={result}
                      isProcessing={isProcessing}
                      soundEnabled={soundEnabled}
                      onToggleSound={handleToggleSound}
                      kegiatanReady={kegiatanReady}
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

              <aside className="flex min-w-0 flex-col gap-3 xl:col-span-1 xl:min-h-0 xl:overflow-y-auto">
                <section className={`${CARD_CLASS} shrink-0 p-3 sm:p-4`}>
                  <div className="mb-3">
                    <p className="text-ui-sm font-semibold text-primary-text">
                      Sesi Presensi
                    </p>
                    <p className="mt-0.5 text-ui-xs text-secondary-text">
                      Pilih cara penentuan sesi presensi.
                    </p>
                  </div>

                  {sesiKegiatan.length > 0 ? (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => handleSelectionModeChange("otomatis")}
                          disabled={isProcessing}
                          aria-pressed={selectionMode === "otomatis"}
                          className={`rounded-lg border px-2 py-2 text-ui-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                            selectionMode === "otomatis"
                              ? "border-primary-green bg-light-green text-primary-green"
                              : "border-border-green bg-card-bg text-secondary-text hover:bg-main-bg"
                          }`}
                        >
                          Otomatis
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSelectionModeChange("manual")}
                          disabled={isProcessing}
                          aria-pressed={selectionMode === "manual"}
                          className={`rounded-lg border px-2 py-2 text-ui-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                            selectionMode === "manual"
                              ? "border-primary-green bg-light-green text-primary-green"
                              : "border-border-green bg-card-bg text-secondary-text hover:bg-main-bg"
                          }`}
                        >
                          Manual
                        </button>
                      </div>

                      <div className="mt-3">
                        <label
                          htmlFor="scanner-sesi"
                          className="mb-1.5 block text-ui-xs font-medium text-secondary-text"
                        >
                          Sesi terpilih
                        </label>

                        <select
                          id="scanner-sesi"
                          value={selectedSesiId ?? ""}
                          onChange={(event) =>
                            handleSelectSesi(event.target.value)
                          }
                          disabled={
                            isProcessing || selectionMode === "otomatis"
                          }
                          className="w-full rounded-lg border border-border-green bg-card-bg px-3 py-2.5 text-ui-sm font-medium text-primary-text outline-none transition focus:border-primary-green focus:ring-2 focus:ring-primary-green/15 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {sesiDenganStatus.map((sesi) => (
                            <option key={sesi.id} value={sesi.id}>
                              {sesi.urutan}. {sesi.nama_sesi} — {sesi.status}
                            </option>
                          ))}
                        </select>
                      </div>

                      {selectedSesi && (
                        <div className="mt-3 space-y-1 border-t border-border-green pt-3 text-ui-xs text-secondary-text">
                          <p className="font-semibold text-primary-text">
                            {selectedSesi.nama_sesi}
                          </p>
                          <p>
                            Mulai: {formatSesiDateTime(selectedSesi.mulai_at)}
                          </p>
                          <p>
                            Selesai:{" "}
                            {formatSesiDateTime(selectedSesi.selesai_at)}
                          </p>
                          <span
                            className={`mt-2 inline-flex rounded-full border px-2.5 py-1 font-semibold ${getStatusStyle(
                              selectedSesiStatus ?? "belum_dimulai",
                            )}`}
                          >
                            {getStatusLabel(
                              selectedSesiStatus ?? "belum_dimulai",
                            )}
                          </span>
                        </div>
                      )}

                      {selectionMode === "otomatis" && (
                        <p className="mt-3 text-ui-xs text-secondary-text">
                          Sesi akan berganti otomatis mengikuti jadwal. Saat
                          proses scan berlangsung, pergantian sesi ditahan
                          sampai proses selesai.
                        </p>
                      )}
                    </>
                  ) : (
                    <div className="rounded-lg bg-main-bg px-3 py-2.5">
                      <p className="text-ui-xs font-medium text-primary-text">
                        Presensi tanpa sesi
                      </p>
                      <p className="mt-1 text-ui-xs text-secondary-text">
                        Mengikuti jadwal utama kegiatan.
                      </p>
                    </div>
                  )}

                  <div
                    className={`mt-3 rounded-lg border px-3 py-2.5 text-ui-xs ${
                      statusPresensi === "berlangsung"
                        ? "border-primary-green/20 bg-light-green text-primary-green"
                        : statusPresensi === "presensi_dibuka"
                          ? "border-blue-200 bg-blue-50 text-blue-700"
                          : statusPresensi === "selesai"
                            ? "border-border-green bg-main-bg text-secondary-text"
                            : "border-amber-200 bg-amber-50 text-amber-800"
                    }`}
                    aria-live="polite"
                  >
                    <div className="flex items-start gap-2">
                      <span className="mt-0.5 shrink-0">
                        {statusPresensi === "berlangsung"
                          ? "✓"
                          : statusPresensi === "presensi_dibuka"
                            ? "◷"
                            : statusPresensi === "selesai"
                              ? "●"
                              : "◷"}
                      </span>
                      <span>{statusMessage}</span>
                    </div>
                  </div>
                </section>

                <section className={`${CARD_CLASS} shrink-0 p-3 sm:p-4`}>
                  <div className="mb-3">
                    <p className="text-ui-sm font-semibold text-primary-text">
                      Mode Presensi
                    </p>
                    <p className="mt-0.5 text-ui-xs text-secondary-text">
                      Tentukan status untuk setiap QR yang dipindai.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 xl:grid-cols-1">
                    <button
                      type="button"
                      onClick={() => handleSelectPresensiMode("hadir")}
                      disabled={isProcessing}
                      aria-pressed={presensiMode === "hadir"}
                      className={`rounded-lg border px-3 py-2.5 text-ui-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                        presensiMode === "hadir"
                          ? "border-primary-green bg-light-green text-primary-green"
                          : "border-border-green bg-card-bg text-secondary-text hover:bg-main-bg"
                      }`}
                    >
                      Hadir
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectPresensiMode("izin")}
                      disabled={isProcessing}
                      aria-pressed={presensiMode === "izin"}
                      className={`rounded-lg border px-3 py-2.5 text-ui-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                        presensiMode === "izin"
                          ? "border-amber-400 bg-amber-50 text-amber-800"
                          : "border-border-green bg-card-bg text-secondary-text hover:bg-main-bg"
                      }`}
                    >
                      Perizinan
                    </button>
                  </div>

                  <div
                    className={`mt-3 rounded-lg px-3 py-2 text-ui-xs ${
                      presensiMode === "izin"
                        ? "bg-amber-50 text-amber-800"
                        : "bg-main-bg text-secondary-text"
                    }`}
                    aria-live="polite"
                  >
                    {presensiMode === "izin"
                      ? "Mode perizinan aktif. Semua QR yang dipindai akan dicatat sebagai izin."
                      : "Mode hadir aktif. Status ditentukan otomatis sebagai hadir atau terlambat berdasarkan waktu scan."}
                  </div>
                </section>
              </aside>
            </div>
          </>
        )}
      </PageContainer>
    </main>
  );
}

export default CheckinScanner;
