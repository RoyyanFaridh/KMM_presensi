"use client";

import { useEffect, useRef, useState, useCallback } from "react";

import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";

import { QR_REGION_ID, FPS } from "../constants";

interface ScannerManualProps {
  onScan: (decodedText: string) => Promise<void>;
  isProcessing: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  kegiatanReady: boolean;
  scannerError: string | null;
  onRetry: () => void;
}

export function ScannerManual({
  onScan,
  isProcessing,
  soundEnabled,
  onToggleSound,
  kegiatanReady,
  scannerError,
  onRetry,
}: ScannerManualProps) {
  const [isStarting, setIsStarting] = useState(true);
  const [isScanning, setIsScanning] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const cameraContainerRef = useRef<HTMLDivElement | null>(null);

  const mountedRef = useRef(true);
  const scanningRef = useRef(false);
  const processingRef = useRef(false);
  const isProcessingRef = useRef(isProcessing);
  const restartingRef = useRef(false);
  const restartRequestedRef = useRef(false);

  const resizeTimerRef = useRef<number | null>(null);
  const previousSizeRef = useRef({ width: 0, height: 0 });
  const onScanRef = useRef(onScan);

  isProcessingRef.current = isProcessing;
  onScanRef.current = onScan;

  // ─── Stop scanner ──────────────────────────────────────────────────────────

  const stopScanner = useCallback(async () => {
    const scanner = scannerRef.current;

    if (!scanner) return;

    scanningRef.current = false;

    if (mountedRef.current) {
      setIsScanning(false);
    }

    try {
      if (scanner.isScanning) {
        await scanner.stop();
      }
    } catch (error) {
      console.error("[ScannerManual] Failed to stop scanner:", error);
    }

    try {
      scanner.clear();
    } catch (error) {
      console.error("[ScannerManual] Failed to clear scanner:", error);
    }

    if (scannerRef.current === scanner) {
      scannerRef.current = null;
    }
  }, []);

  // ─── Start scanner ─────────────────────────────────────────────────────────

  const startScanner = useCallback(
    async (force = false) => {
      if (!mountedRef.current || !kegiatanReady) return;

      if (restartingRef.current) {
        if (force) {
          restartRequestedRef.current = true;
        }

        return;
      }

      if (scanningRef.current && !force) return;

      restartingRef.current = true;
      restartRequestedRef.current = false;

      if (mountedRef.current) {
        setIsStarting(true);
        setLocalError(null);
      }

      try {
        const element = document.getElementById(QR_REGION_ID);

        if (!element) {
          throw new Error("Area scanner tidak ditemukan.");
        }

        if (scannerRef.current) {
          await stopScanner();
        }

        if (!mountedRef.current) return;

        const cameraContainer = cameraContainerRef.current;

        if (!cameraContainer) {
          throw new Error("Container kamera tidak ditemukan.");
        }

        const cameraWidth = cameraContainer.clientWidth;
        const cameraHeight = cameraContainer.clientHeight;

        const cameraConfig = {
          fps: FPS,

          qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
            const availableSize = Math.min(viewfinderWidth, viewfinderHeight);

            const isDesktop = window.matchMedia("(min-width: 768px)").matches;

            const maxQrSize = isDesktop ? 360 : 280;

            const qrSize = Math.min(Math.floor(availableSize * 0.8), maxQrSize);

            return {
              width: qrSize,
              height: qrSize,
            };
          },

          aspectRatio: cameraHeight > 0 ? cameraWidth / cameraHeight : 1,

          disableFlip: false,
        };

        console.log("[ScannerManual] Camera container:", {
          width: cameraWidth,
          height: cameraHeight,
          aspectRatio: cameraConfig.aspectRatio,
          fps: FPS,
        });

        const html5QrCode = new Html5Qrcode(QR_REGION_ID, {
          verbose: false,
          formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        });

        scannerRef.current = html5QrCode;

        let lastDecodeErrorAt = 0;

        await html5QrCode.start(
          { facingMode: "environment" },
          cameraConfig,

          async (decodedText: string) => {
            console.log("[QR DETECTED]", decodedText);

            if (
              processingRef.current ||
              isProcessingRef.current ||
              !mountedRef.current
            ) {
              return;
            }

            processingRef.current = true;

            try {
              await onScanRef.current(decodedText);
            } catch (error) {
              console.error("[ScannerManual] Scan processing error:", error);
            } finally {
              processingRef.current = false;
            }
          },

          (errorMessage: string) => {
            const now = Date.now();

            if (now - lastDecodeErrorAt >= 2000) {
              console.debug("[QR DECODE ATTEMPT]", errorMessage);
              lastDecodeErrorAt = now;
            }
          },
        );

        if (!mountedRef.current) {
          await stopScanner();
          return;
        }

        scanningRef.current = true;
        setIsScanning(true);
        setIsStarting(false);

        console.log("[ScannerManual] Scanner successfully started.");
      } catch (err: unknown) {
        console.error("[ScannerManual] Camera start error:", err);

        if (!mountedRef.current) return;

        scanningRef.current = false;
        setIsScanning(false);
        setIsStarting(false);

        const message =
          err instanceof Error
            ? err.message
            : "Gagal mengakses kamera. Pastikan izin kamera aktif.";

        setLocalError(message);
      } finally {
        restartingRef.current = false;

        if (
          restartRequestedRef.current &&
          mountedRef.current &&
          kegiatanReady
        ) {
          restartRequestedRef.current = false;

          window.setTimeout(() => {
            if (mountedRef.current) {
              void startScanner(true);
            }
          }, 150);
        }
      }
    },
    [kegiatanReady, stopScanner],
  );

  // ─── Initial camera setup and cleanup ──────────────────────────────────────

  useEffect(() => {
    mountedRef.current = true;

    if (kegiatanReady) {
      const timer = window.setTimeout(() => {
        void startScanner();
      }, 300);

      return () => {
        window.clearTimeout(timer);
        mountedRef.current = false;
        restartRequestedRef.current = false;
        void stopScanner();
      };
    }

    setIsStarting(false);
    setIsScanning(false);

    return () => {
      mountedRef.current = false;
      restartRequestedRef.current = false;
      void stopScanner();
    };
  }, [kegiatanReady, startScanner, stopScanner]);

  // ─── Handle camera container resize ────────────────────────────────────────

  useEffect(() => {
    const container = cameraContainerRef.current;

    if (!container || !kegiatanReady) return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];

      if (!entry) return;

      const width = Math.round(entry.contentRect.width);
      const height = Math.round(entry.contentRect.height);

      if (width === 0 || height === 0) return;

      const previous = previousSizeRef.current;

      if (previous.width === 0 || previous.height === 0) {
        previousSizeRef.current = { width, height };
        return;
      }

      const widthChanged = Math.abs(width - previous.width) > 80;

      const previousRatio = previous.width / previous.height;
      const currentRatio = width / height;

      const orientationChanged = Math.abs(currentRatio - previousRatio) > 0.35;

      if (!widthChanged && !orientationChanged) return;

      previousSizeRef.current = { width, height };

      if (!scanningRef.current) return;

      if (resizeTimerRef.current !== null) {
        window.clearTimeout(resizeTimerRef.current);
      }

      resizeTimerRef.current = window.setTimeout(() => {
        if (!mountedRef.current || !kegiatanReady || !scanningRef.current) {
          return;
        }

        void startScanner(true);
      }, 800);
    });

    observer.observe(container);

    return () => {
      observer.disconnect();

      if (resizeTimerRef.current !== null) {
        window.clearTimeout(resizeTimerRef.current);
        resizeTimerRef.current = null;
      }

      previousSizeRef.current = {
        width: 0,
        height: 0,
      };
    };
  }, [kegiatanReady, startScanner]);

  // ─── Error state ──────────────────────────────────────────────────────────

  const activeError = scannerError || localError;

  return (
    <div className="min-w-0">
      <style jsx global>{`
        #${QR_REGION_ID} video {
          transform: scaleX(-1) !important;
          -webkit-transform: scaleX(-1) !important;
        }
      `}</style>

      {/* Scanner header */}
      <div className="flex flex-col gap-3 border-b border-border-green px-4 pb-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="min-w-0">
          <h2 className="text-ui-lg font-semibold text-primary-text">
            Kamera Scanner
          </h2>

          <p className="mt-0.5 text-ui-sm text-secondary-text">
            Arahkan QR personal Generus ke kamera.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Sound toggle */}
          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={soundEnabled}
            title={
              soundEnabled
                ? "Matikan suara notifikasi"
                : "Aktifkan suara notifikasi"
            }
            className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-ui-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-green/30 ${
              soundEnabled
                ? "border-accent-green/30 bg-main-bg text-primary-green hover:bg-accent-green/10"
                : "border-border-green bg-white text-secondary-text hover:bg-main-bg hover:text-primary-text"
            }`}
          >
            {soundEnabled ? (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-4 w-4 shrink-0"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M11 5 6 9H3v6h3l5 4V5Z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.5 8.5a5 5 0 0 1 0 7"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M18.5 5.5a9 9 0 0 1 0 13"
                />
              </svg>
            ) : (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-4 w-4 shrink-0"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M11 5 6 9H3v6h3l5 4V5Z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m16 9 5 6m0-6-5 6"
                />
              </svg>
            )}

            {soundEnabled ? "Suara aktif" : "Aktifkan suara"}
          </button>

          {/* Scanner status */}
          <div className="inline-flex shrink-0 items-center gap-1.5 text-ui-xs">
            <span
              className={`h-2 w-2 rounded-full ${
                isScanning ? "animate-pulse bg-emerald-500" : "bg-gray-300"
              }`}
            />

            <span
              className={
                isScanning
                  ? "font-medium text-emerald-600"
                  : "text-secondary-text"
              }
            >
              {isScanning
                ? "Scanner aktif"
                : isStarting
                  ? "Menyiapkan kamera"
                  : "Scanner tidak aktif"}
            </span>
          </div>
        </div>
      </div>

      {/* Camera area */}
      <div className="p-3 sm:p-4 md:p-5">
        <div
          ref={cameraContainerRef}
          className="relative mx-auto aspect-square w-full overflow-hidden rounded-xl border border-border-green bg-gray-950 md:aspect-video"
        >
          <div
            id={QR_REGION_ID}
            className="relative h-full w-full overflow-hidden"
          />

          {/* Camera loading */}
          {isStarting && !activeError && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-gray-950/90">
              <div className="text-center text-white">
                <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-white/20 border-t-white" />

                <p className="mt-3 text-ui-sm font-medium">Menyiapkan kamera</p>

                <p className="mt-1 text-ui-xs text-gray-400">
                  Mohon tunggu sebentar.
                </p>
              </div>
            </div>
          )}

          {/* No activity selected */}
          {!kegiatanReady && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-gray-950/90">
              <div className="px-5 text-center text-white">
                <svg
                  className="mx-auto h-9 w-9 text-gray-400"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8 7V3m8 4V3M4 11h16M5 5h14a1 1 0 0 1 1 1v13H4V6a1 1 0 0 1 1-1Z"
                  />
                </svg>

                <p className="mt-3 text-ui-base font-semibold">
                  Pilih Kegiatan Terlebih Dahulu
                </p>

                <p className="mt-1 text-ui-xs text-gray-400">
                  Kamera akan aktif setelah kegiatan dipilih.
                </p>
              </div>
            </div>
          )}

          {/* Camera error */}
          {activeError && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-gray-950/95 p-5">
              <div className="max-w-sm text-center text-white">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-500/15 text-red-400">
                  <svg
                    className="h-6 w-6"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 9v4m0 4h.01M5 19h14L12 5 5 19Z"
                    />
                  </svg>
                </div>

                <p className="mt-3 text-ui-base font-semibold">
                  Kamera Bermasalah
                </p>

                <p className="mt-1 text-ui-xs leading-relaxed text-gray-400">
                  {activeError}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    onRetry();
                    void startScanner(true);
                  }}
                  className="mt-4 inline-flex min-h-9 items-center justify-center rounded-lg bg-primary-green px-4 py-2 text-ui-sm font-semibold text-white transition-colors hover:bg-primary-green/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                >
                  Coba Lagi
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Scanner instruction */}
        {!activeError && kegiatanReady && (
          <p className="mt-3 text-center text-ui-xs leading-relaxed text-secondary-text">
            Posisikan QR di dalam kotak. Scanner tetap aktif untuk peserta
            berikutnya.
          </p>
        )}
      </div>
    </div>
  );
}

export default ScannerManual;
