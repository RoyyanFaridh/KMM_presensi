
"use client";

import React, {
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";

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
  const [isFocused, setIsFocused] = useState(false);
  const [scanCount, setScanCount] = useState(0);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const bufferRef = useRef("");
  const isProcessingRef = useRef(false);
  const lastScanRef = useRef("");
  const resultTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    isProcessingRef.current = isProcessing;
  }, [isProcessing]);

  const ensureFocus = useCallback(() => {
    if (!kegiatanReady || isProcessingRef.current) return;

    if (inputRef.current && document.activeElement !== inputRef.current) {
      inputRef.current.focus({ preventScroll: true });
    }
  }, [kegiatanReady]);

  useEffect(() => {
    if (!kegiatanReady) {
      setIsFocused(false);
      return;
    }

    const focusTimer = window.setTimeout(() => {
      ensureFocus();
    }, 100);

    const handleWindowFocus = () => {
      window.setTimeout(ensureFocus, 100);
    };

    window.addEventListener("focus", handleWindowFocus);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("focus", handleWindowFocus);
    };
  }, [kegiatanReady, ensureFocus]);

  useEffect(() => {
    if (kegiatanReady && !isProcessing) {
      ensureFocus();
    }
  }, [kegiatanReady, isProcessing, ensureFocus]);

  useEffect(() => {
    return () => {
      if (resultTimeoutRef.current) {
        clearTimeout(resultTimeoutRef.current);
      }
    };
  }, []);

  const showResult = useCallback((result: ScanResult) => {
    if (resultTimeoutRef.current) {
      clearTimeout(resultTimeoutRef.current);
    }

    setScanResult(result);

    resultTimeoutRef.current = setTimeout(() => {
      setScanResult(null);
    }, 4000);
  }, []);

  const handleProcessScan = useCallback(
    async (code: string) => {
      const trimmed = code.trim();

      if (!trimmed || isProcessingRef.current || !kegiatanReady) {
        return;
      }

      isProcessingRef.current = true;
      lastScanRef.current = trimmed;

      bufferRef.current = "";
      setRawBuffer("");
      setLastScannedText(trimmed);
      setScanCount((prev) => prev + 1);

      if (inputRef.current) {
        inputRef.current.value = "";
      }

      try {
        const success = await onScan(trimmed);

        showResult({
          type: success ? "success" : "error",
          message: success
            ? "Presensi berhasil diproses."
            : "Presensi gagal diproses. Periksa notifikasi atau alasan penolakan.",
        });
      } catch {
        showResult({
          type: "error",
          message: "Terjadi kesalahan saat memproses presensi.",
        });
      } finally {
        isProcessingRef.current = false;
        bufferRef.current = "";

        if (inputRef.current) {
          inputRef.current.value = "";
        }

        setRawBuffer("");

        window.setTimeout(() => {
          ensureFocus();
        }, 100);
      }
    },
    [onScan, kegiatanReady, showResult, ensureFocus]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();

        const fullCode = bufferRef.current || inputRef.current?.value || "";

        bufferRef.current = "";
        setRawBuffer("");

        if (inputRef.current) {
          inputRef.current.value = "";
        }

        if (fullCode.trim()) {
          void handleProcessScan(fullCode);
        }

        return;
      }

      if (isProcessingRef.current || !kegiatanReady) {
        return;
      }

      if (e.key === "Backspace") {
        bufferRef.current = bufferRef.current.slice(0, -1);
        setRawBuffer(bufferRef.current);
        return;
      }

      if (e.key.length !== 1) {
        return;
      }

      bufferRef.current += e.key;
      setRawBuffer(bufferRef.current);
    },
    [handleProcessScan, kegiatanReady]
  );

  const statusText = !kegiatanReady
    ? "Pilih kegiatan terlebih dahulu"
    : isProcessing
      ? "Memproses presensi..."
      : isFocused
        ? "Scanner alat siap"
        : "Mengaktifkan scanner...";

  const statusColor = !kegiatanReady
    ? "bg-gray-400"
    : isProcessing
      ? "bg-amber-500"
      : isFocused
        ? "bg-emerald-500"
        : "bg-gray-400";

  return (
    <div
      onClick={ensureFocus}
      className="cursor-pointer select-none"
    >
      <input
        ref={inputRef}
        type="text"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        onKeyDown={handleKeyDown}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        className="fixed left-0 top-0 h-px w-px opacity-0 pointer-events-none"
        tabIndex={-1}
        aria-hidden="true"
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-4 py-2.5 sm:px-5">
        <div className="min-w-0">
          <h2 className="text-ui-lg font-semibold text-gray-800">
            Scanner Alat
          </h2>
          <p className="mt-0.5 text-ui-base text-gray-400">
            Pemindaian QR menggunakan perangkat USB / Bluetooth HID.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSound();
            }}
            aria-pressed={soundEnabled}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-ui-base font-medium transition-colors ${soundEnabled
                ? "border-teal-200 bg-teal-50 text-teal-700 hover:bg-teal-100"
                : "border-gray-200 bg-white text-gray-500 hover:bg-gray-50"
              }`}
            title={soundEnabled ? "Matikan suara" : "Aktifkan suara"}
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

          <div className="flex shrink-0 items-center gap-1.5 text-ui-base">
            <span
              className={`h-1.5 w-1.5 rounded-full ${statusColor} ${isProcessing ? "animate-pulse" : ""
                }`}
            />
            <span
              className={
                isProcessing
                  ? "text-amber-600"
                  : kegiatanReady && isFocused
                    ? "text-emerald-600"
                    : "text-gray-400"
              }
            >
              {statusText}
            </span>
          </div>
        </div>
      </div>

      <div className="p-3 sm:p-4 md:p-5">
        <div className="mx-auto w-full max-w-3xl space-y-4">
          <div className="rounded-xl border border-gray-200 bg-white p-5 sm:p-7">
            <div className="flex flex-col items-center justify-center text-center">
              <div
                className={`mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border transition-colors ${isProcessing
                    ? "border-amber-200 bg-amber-50 text-amber-600"
                    : kegiatanReady
                      ? "border-teal-100 bg-teal-50 text-teal-700"
                      : "border-gray-200 bg-gray-50 text-gray-400"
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

              <h3 className="text-ui-lg font-semibold text-gray-800">
                {!kegiatanReady
                  ? "Kegiatan Belum Dipilih"
                  : isProcessing
                    ? "Memproses Presensi"
                    : "Scanner Siap Digunakan"}
              </h3>

              <p className="mt-1.5 max-w-md text-ui-lg leading-relaxed text-gray-500">
                {!kegiatanReady
                  ? "Pilih kegiatan terlebih dahulu sebelum melakukan pemindaian QR."
                  : isProcessing
                    ? "Sedang memvalidasi dan menyimpan data presensi peserta."
                    : "Arahkan scanner USB atau Bluetooth ke kode QR peserta. Sistem akan membaca dan memproses hasil pemindaian secara otomatis."}
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-ui-base font-medium ${!kegiatanReady
                      ? "bg-gray-100 text-gray-500"
                      : isProcessing
                        ? "bg-amber-50 text-amber-700"
                        : "bg-emerald-50 text-emerald-700"
                    }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${!kegiatanReady
                        ? "bg-gray-400"
                        : isProcessing
                          ? "bg-amber-500 animate-pulse"
                          : "bg-emerald-500"
                      }`}
                  />
                  {!kegiatanReady
                    ? "Tidak aktif"
                    : isProcessing
                      ? "Sedang memproses"
                      : "Menunggu pemindaian"}
                </span>

                <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1.5 text-ui-base font-medium text-teal-700">
                  <svg
                    className="h-3 w-3"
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

            <div className="mt-6 rounded-lg border border-gray-100 bg-gray-50 px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-ui-base font-medium text-gray-500">
                    Input Scanner
                  </p>
                  <p className="mt-1 truncate font-mono text-ui-lg text-gray-700">
                    {rawBuffer || (
                      <span className="font-sans text-gray-400">
                        Menunggu input QR...
                      </span>
                    )}
                  </p>
                </div>

                <div className="shrink-0 border-l border-gray-200 pl-4 text-right">
                  <p className="text-ui-base text-gray-500">
                    Total scan
                  </p>
                  <p className="mt-1 text-ui-lg font-semibold tabular-nums text-gray-800">
                    {scanCount}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {scanResult && (
            <div
              role="status"
              aria-live="polite"
              className={`flex items-start gap-3 rounded-lg border p-4 ${scanResult.type === "success"
                  ? "border-emerald-200 bg-emerald-50"
                  : "border-red-200 bg-red-50"
                }`}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${scanResult.type === "success"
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
                  className={`text-ui-lg font-semibold ${scanResult.type === "success"
                      ? "text-emerald-800"
                      : "text-red-800"
                    }`}
                >
                  {scanResult.type === "success"
                    ? "Pemindaian Berhasil"
                    : "Pemindaian Gagal"}
                </p>

                <p
                  className={`mt-1 text-ui-lg leading-relaxed ${scanResult.type === "success"
                      ? "text-emerald-700"
                      : "text-red-700"
                    }`}
                >
                  {scanResult.message}
                </p>

                {lastScannedText && (
                  <p className="mt-1.5 truncate font-mono text-ui-base text-gray-500">
                    QR: {lastScannedText}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="rounded-lg border border-gray-200 bg-white px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-ui-base font-semibold text-gray-700">
                  Pemindaian Terakhir
                </p>
                <p className="mt-1 truncate font-mono text-ui-base text-gray-500">
                  {lastScannedText || "Belum ada pemindaian"}
                </p>
              </div>

              {scanCount > 0 && (
                <span className="shrink-0 rounded-full bg-gray-100 px-2.5 py-1 text-ui-base font-medium text-gray-600">
                  {scanCount} scan
                </span>
              )}
            </div>
          </div>

          <p className="text-center text-ui-base leading-4 text-gray-400">
            Pastikan scanner USB atau Bluetooth terhubung dan menggunakan
            mode keyboard wedge / HID. Scanner akan otomatis menerima input
            selama halaman ini aktif.
          </p>
        </div>
      </div>
    </div>
  );
}
