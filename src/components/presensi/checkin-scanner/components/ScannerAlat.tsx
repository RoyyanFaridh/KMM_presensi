"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface ScannerAlatProps {
  onScan: (decodedText: string) => Promise<boolean>;
  isProcessing: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  kegiatanReady: boolean;
}

type ScanResult = {
  type: "success" | "error";
  message: string;
};

export function ScannerAlat({
  onScan,
  isProcessing,
  soundEnabled,
  onToggleSound,
  kegiatanReady,
}: ScannerAlatProps) {
  const [rawBuffer, setRawBuffer] = useState("");
  const [lastScannedText, setLastScannedText] = useState("");
  const [scanCount, setScanCount] = useState(0);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);

  const bufferRef = useRef("");
  const isProcessingRef = useRef(isProcessing);
  const onScanRef = useRef(onScan);

  const bufferTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resultTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  isProcessingRef.current = isProcessing;
  onScanRef.current = onScan;

  // ─── Clear buffer ──────────────────────────────────────────────────────────

  const clearBuffer = useCallback(() => {
    bufferRef.current = "";
    setRawBuffer("");

    if (bufferTimeoutRef.current) {
      clearTimeout(bufferTimeoutRef.current);
      bufferTimeoutRef.current = null;
    }
  }, []);

  // ─── Show scan result ──────────────────────────────────────────────────────

  const showResult = useCallback((result: ScanResult) => {
    if (resultTimeoutRef.current) {
      clearTimeout(resultTimeoutRef.current);
    }

    setScanResult(result);

    resultTimeoutRef.current = setTimeout(() => {
      setScanResult(null);
      resultTimeoutRef.current = null;
    }, 4000);
  }, []);

  // ─── Process scanned QR ────────────────────────────────────────────────────

  const handleProcessScan = useCallback(
    async (code: string) => {
      const trimmed = code.trim();

      if (!trimmed || isProcessingRef.current || !kegiatanReady) {
        return;
      }

      isProcessingRef.current = true;
      clearBuffer();

      setLastScannedText(trimmed);
      setScanCount((prev) => prev + 1);

      try {
        const success = await onScanRef.current(trimmed);

        showResult({
          type: success ? "success" : "error",
          message: success
            ? "Presensi berhasil diproses."
            : "Presensi gagal diproses. Periksa notifikasi atau alasan penolakan.",
        });
      } catch (error) {
        console.error("[ScannerAlat] Scan processing error:", error);

        showResult({
          type: "error",
          message: "Terjadi kesalahan saat memproses presensi.",
        });
      } finally {
        isProcessingRef.current = false;
        clearBuffer();
      }
    },
    [kegiatanReady, clearBuffer, showResult],
  );

  // ─── Global keyboard listener ──────────────────────────────────────────────

  useEffect(() => {
    if (!kegiatanReady) {
      clearBuffer();
      return;
    }

    const isEditableElement = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;

      return Boolean(
        target.closest(
          [
            "input",
            "textarea",
            "select",
            '[contenteditable="true"]',
            '[role="textbox"]',
          ].join(","),
        ),
      );
    };

    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      // Jangan mengambil alih ketikan pengguna pada kolom formulir.
      if (isEditableElement(event.target)) return;

      // Abaikan shortcut browser atau kombinasi tombol.
      if (event.ctrlKey || event.altKey || event.metaKey) return;

      if (isProcessingRef.current) return;

      if (event.key === "Enter") {
        if (!bufferRef.current) return;

        event.preventDefault();

        const scannedCode = bufferRef.current;
        clearBuffer();

        void handleProcessScan(scannedCode);
        return;
      }

      if (event.key === "Backspace") {
        if (!bufferRef.current) return;

        event.preventDefault();

        bufferRef.current = bufferRef.current.slice(0, -1);
        setRawBuffer(bufferRef.current);
        return;
      }

      // Hanya menerima karakter biasa dari scanner.
      if (event.key.length !== 1) return;

      event.preventDefault();

      bufferRef.current += event.key;
      setRawBuffer(bufferRef.current);

      // Bersihkan buffer jika scanner berhenti mengirim karakter.
      if (bufferTimeoutRef.current) {
        clearTimeout(bufferTimeoutRef.current);
      }

      bufferTimeoutRef.current = setTimeout(() => {
        clearBuffer();
      }, 1500);
    };

    document.addEventListener("keydown", handleGlobalKeyDown, true);

    return () => {
      document.removeEventListener("keydown", handleGlobalKeyDown, true);
      clearBuffer();
    };
  }, [kegiatanReady, handleProcessScan, clearBuffer]);

  // ─── Sync processing state ─────────────────────────────────────────────────

  useEffect(() => {
    isProcessingRef.current = isProcessing;
  }, [isProcessing]);

  // ─── Cleanup ───────────────────────────────────────────────────────────────

  useEffect(() => {
    return () => {
      if (bufferTimeoutRef.current) {
        clearTimeout(bufferTimeoutRef.current);
      }

      if (resultTimeoutRef.current) {
        clearTimeout(resultTimeoutRef.current);
      }
    };
  }, []);

  // ─── Status ────────────────────────────────────────────────────────────────

  const statusText = !kegiatanReady
    ? "Pilih kegiatan terlebih dahulu"
    : isProcessing
      ? "Memproses presensi..."
      : "Menunggu pemindaian";

  const statusColor = !kegiatanReady
    ? "bg-gray-400"
    : isProcessing
      ? "bg-amber-500"
      : "bg-emerald-500";

  return (
    <div className="min-w-0">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-border-green px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="min-w-0">
          <h2 className="text-ui-lg font-semibold text-primary-text">
            Scanner Alat
          </h2>

          <p className="mt-0.5 text-ui-sm text-secondary-text">
            Pemindaian QR menggunakan perangkat USB / Bluetooth HID.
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
              className={`h-2 w-2 rounded-full ${statusColor} ${
                isProcessing ? "animate-pulse" : ""
              }`}
            />

            <span
              className={
                isProcessing
                  ? "font-medium text-amber-600"
                  : kegiatanReady
                    ? "text-emerald-600"
                    : "text-secondary-text"
              }
            >
              {statusText}
            </span>
          </div>
        </div>
      </div>

      {/* Scanner content */}
      <div className="p-3 sm:p-4 md:p-5">
        <div className="mx-auto w-full max-w-3xl space-y-4">
          {/* Main scanner card */}
          <div className="rounded-2xl border border-border-green bg-white p-5 sm:p-7">
            <div className="flex flex-col items-center justify-center text-center">
              {/* Scanner icon */}
              <div
                className={`mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border transition-colors ${
                  isProcessing
                    ? "border-amber-200 bg-amber-50 text-amber-600"
                    : kegiatanReady
                      ? "border-accent-green/20 bg-main-bg text-primary-green"
                      : "border-border-green bg-gray-50 text-gray-400"
                }`}
              >
                {isProcessing ? (
                  <svg
                    className="h-8 w-8 animate-spin"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <circle
                      cx="12"
                      cy="12"
                      r="9"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeOpacity="0.2"
                    />
                    <path
                      d="M21 12a9 9 0 0 0-9-9"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                ) : (
                  <svg
                    className="h-8 w-8"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M4 4h5v5H4zM15 4h5v5h-5zM4 15h5v5H4zM15 15h2v2h-2zM19 15v5M15 19h2"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 4v2m0 3v2m-3 1h6"
                    />
                  </svg>
                )}
              </div>

              <h3 className="text-ui-lg font-semibold text-primary-text">
                {!kegiatanReady
                  ? "Kegiatan Belum Dipilih"
                  : isProcessing
                    ? "Memproses Presensi"
                    : "Scanner Siap Digunakan"}
              </h3>

              <p className="mt-1.5 max-w-md text-ui-sm leading-relaxed text-secondary-text">
                {!kegiatanReady
                  ? "Pilih kegiatan terlebih dahulu sebelum melakukan pemindaian QR."
                  : isProcessing
                    ? "Sedang memvalidasi dan menyimpan data presensi peserta."
                    : "Arahkan scanner USB atau Bluetooth ke kode QR peserta. Sistem akan membaca dan memproses hasil pemindaian secara otomatis."}
              </p>

              {/* Status badges */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-ui-xs font-medium ${
                    !kegiatanReady
                      ? "bg-gray-100 text-gray-500"
                      : isProcessing
                        ? "bg-amber-50 text-amber-700"
                        : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      !kegiatanReady
                        ? "bg-gray-400"
                        : isProcessing
                          ? "animate-pulse bg-amber-500"
                          : "bg-emerald-500"
                    }`}
                  />

                  {!kegiatanReady
                    ? "Tidak aktif"
                    : isProcessing
                      ? "Sedang memproses"
                      : "Menunggu pemindaian"}
                </span>

                <span className="inline-flex items-center gap-1.5 rounded-full bg-main-bg px-3 py-1.5 text-ui-xs font-medium text-primary-green">
                  <svg
                    className="h-3.5 w-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 18h.01M8 21h8a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2Z"
                    />
                  </svg>
                  USB / Bluetooth HID
                </span>
              </div>
            </div>

            {/* Current scanner input */}
            <div className="mt-6 rounded-xl border border-border-green bg-main-bg/50 px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-ui-xs font-medium text-secondary-text">
                    Input Scanner
                  </p>

                  <p className="mt-1 truncate font-mono text-ui-sm text-primary-text">
                    {rawBuffer || (
                      <span className="font-sans text-secondary-text">
                        Menunggu input QR...
                      </span>
                    )}
                  </p>
                </div>

                <div className="shrink-0 border-l border-border-green pl-4 text-right">
                  <p className="text-ui-xs text-secondary-text">Total scan</p>

                  <p className="mt-1 text-ui-lg font-semibold tabular-nums text-primary-text">
                    {scanCount}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Scan result */}
          {scanResult && (
            <div
              role="status"
              aria-live="polite"
              className={`flex items-start gap-3 rounded-xl border p-4 ${
                scanResult.type === "success"
                  ? "border-emerald-200 bg-emerald-50"
                  : "border-red-200 bg-red-50"
              }`}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  scanResult.type === "success"
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-red-100 text-red-700"
                }`}
              >
                {scanResult.type === "success" ? (
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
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
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 9v4m0 4h.01M5 19h14L12 5 5 19Z"
                    />
                  </svg>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p
                  className={`text-ui-sm font-semibold ${
                    scanResult.type === "success"
                      ? "text-emerald-800"
                      : "text-red-800"
                  }`}
                >
                  {scanResult.type === "success"
                    ? "Pemindaian Berhasil"
                    : "Pemindaian Gagal"}
                </p>

                <p
                  className={`mt-1 text-ui-sm leading-relaxed ${
                    scanResult.type === "success"
                      ? "text-emerald-700"
                      : "text-red-700"
                  }`}
                >
                  {scanResult.message}
                </p>

                {lastScannedText && (
                  <p className="mt-1.5 truncate font-mono text-ui-xs text-gray-500">
                    QR: {lastScannedText}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Last scanned */}
          <div className="rounded-xl border border-border-green bg-white px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-ui-xs font-semibold text-primary-text">
                  Pemindaian Terakhir
                </p>

                <p className="mt-1 truncate font-mono text-ui-xs text-secondary-text">
                  {lastScannedText || "Belum ada pemindaian"}
                </p>
              </div>

              {scanCount > 0 && (
                <span className="shrink-0 rounded-full bg-main-bg px-2.5 py-1 text-ui-xs font-medium text-primary-green">
                  {scanCount} scan
                </span>
              )}
            </div>
          </div>

          {/* Instructions */}
          <p className="text-center text-ui-xs leading-relaxed text-secondary-text">
            Pastikan scanner USB atau Bluetooth terhubung dan menggunakan mode
            keyboard wedge / HID. Scanner dapat digunakan tanpa mengeklik kolom
            input selama halaman ini aktif.
          </p>
        </div>
      </div>
    </div>
  );
}

export default ScannerAlat;
