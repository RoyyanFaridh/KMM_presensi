
"use client";

import React, {
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import { Html5Qrcode } from "html5-qrcode";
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
      console.error(
        "[ScannerManual] Failed to stop scanner:",
        error
      );
    }

    try {
      scanner.clear();
    } catch (error) {
      console.error(
        "[ScannerManual] Failed to clear scanner:",
        error
      );
    }

    if (scannerRef.current === scanner) {
      scannerRef.current = null;
    }
  }, []);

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

        const cameraConfig = {
          fps: FPS,
          qrbox: (
            viewfinderWidth: number,
            viewfinderHeight: number
          ) => {
            const availableSize = Math.min(
              viewfinderWidth,
              viewfinderHeight
            );

            const qrSize = Math.floor(availableSize * 0.72);

            return {
              width: qrSize,
              height: qrSize,
            };
          },
          disableFlip: false,
        };

        const html5QrCode = new Html5Qrcode(QR_REGION_ID, {
          verbose: false,
          formatsToSupport: [0],
        });

        scannerRef.current = html5QrCode;

        await html5QrCode.start(
          { facingMode: "environment" },
          cameraConfig,
          async (decodedText: string) => {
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
              console.error(
                "[ScannerManual] Scan processing error:",
                error
              );
            } finally {
              processingRef.current = false;
            }
          },
          () => { }
        );

        if (!mountedRef.current) {
          await stopScanner();
          return;
        }

        scanningRef.current = true;
        setIsScanning(true);
        setIsStarting(false);
      } catch (err: unknown) {
        console.error(
          "[ScannerManual] Camera start error:",
          err
        );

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
    [kegiatanReady, stopScanner]
  );

  useEffect(() => {
    mountedRef.current = true;

    if (kegiatanReady) {
      const timer = window.setTimeout(() => {
        void startScanner();
      }, 100);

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

  useEffect(() => {
    const container = cameraContainerRef.current;

    if (!container || !kegiatanReady) return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];

      if (!entry) return;

      const width = Math.round(entry.contentRect.width);
      const height = Math.round(entry.contentRect.height);

      const previous = previousSizeRef.current;

      if (previous.width === 0 || previous.height === 0) {
        previousSizeRef.current = { width, height };
        return;
      }

      const widthChanged =
        Math.abs(width - previous.width) > 40;

      const heightChanged =
        Math.abs(height - previous.height) > 40;

      if (!widthChanged && !heightChanged) return;

      previousSizeRef.current = { width, height };

      if (resizeTimerRef.current !== null) {
        window.clearTimeout(resizeTimerRef.current);
      }

      resizeTimerRef.current = window.setTimeout(() => {
        if (!mountedRef.current || !kegiatanReady) return;

        void startScanner(true);
      }, 500);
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

  const activeError = scannerError || localError;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-4 py-2.5 sm:px-5">
        <div className="min-w-0">
          <h2 className="text-xs font-semibold text-gray-800">
            Kamera Scanner
          </h2>

          <p className="mt-0.5 text-[10px] text-gray-400">
            Arahkan QR personal Generus ke kamera.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={soundEnabled}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[10px] font-medium transition-colors ${soundEnabled
                ? "border-teal-200 bg-teal-50 text-teal-700 hover:bg-teal-100"
                : "border-gray-200 bg-white text-gray-500 hover:bg-gray-50 hover:text-gray-700"
              }`}
            title={
              soundEnabled
                ? "Matikan suara notifikasi"
                : "Aktifkan suara notifikasi"
            }
          >
            {soundEnabled ? (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-3.5 w-3.5"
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
                className="h-3.5 w-3.5"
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

          <div className="flex shrink-0 items-center gap-1.5 text-[10px]">
            <span
              className={`h-1.5 w-1.5 rounded-full ${isScanning
                  ? "animate-pulse bg-emerald-500"
                  : "bg-gray-300"
                }`}
            />

            <span
              className={
                isScanning
                  ? "text-emerald-600"
                  : "text-gray-400"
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

      <div className="p-3 sm:p-4 md:p-5">
        <div
          ref={cameraContainerRef}
          className="relative mx-auto w-full overflow-hidden rounded-lg bg-gray-950 aspect-square md:aspect-video"
        >
          <div
            id={QR_REGION_ID}
            className="absolute inset-0 h-full w-full"
          />

          <style>
            {`
              #${QR_REGION_ID} {
                width: 100%;
                height: 100%;
                overflow: hidden;
              }

              #${QR_REGION_ID} video {
                width: 100% !important;
                height: 100% !important;
                object-fit: cover !important;
              }
            `}
          </style>

          {isStarting && !activeError && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-gray-950/90">
              <div className="text-center text-white">
                <div className="mx-auto h-5 w-5 animate-spin rounded-full border-2 border-white/20 border-t-white" />

                <p className="mt-3 text-[11px] font-medium sm:text-xs">
                  Menyiapkan kamera
                </p>
              </div>
            </div>
          )}

          {!kegiatanReady && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-gray-950/90">
              <div className="px-5 text-center text-white">
                <svg
                  className="mx-auto h-8 w-8 text-gray-400"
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

                <p className="mt-3 text-xs font-semibold">
                  Pilih Kegiatan Terlebih Dahulu
                </p>

                <p className="mt-1 text-[10px] text-gray-400">
                  Kamera akan aktif setelah kegiatan dipilih.
                </p>
              </div>
            </div>
          )}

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

                <p className="mt-3 text-xs font-semibold">
                  Kamera Bermasalah
                </p>

                <p className="mt-1 text-[10px] leading-relaxed text-gray-400">
                  {activeError}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    onRetry();
                    void startScanner(true);
                  }}
                  className="mt-4 rounded-lg bg-teal-600 px-4 py-2 text-[11px] font-semibold text-white transition-colors hover:bg-teal-700 active:bg-teal-800"
                >
                  Coba Lagi
                </button>
              </div>
            </div>
          )}
        </div>

        {!activeError && kegiatanReady && (
          <p className="mt-3 w-full text-center text-[10px] leading-4 text-gray-400">
            Posisikan QR di dalam kotak. Scanner tetap aktif
            untuk peserta berikutnya.
          </p>
        )}
      </div>
    </div>
  );
}
