"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { scanMudamudiQR } from "../../../../backend/presensi/public";

import { MUDA_MUDI_QR_PREFIX, SCAN_COOLDOWN } from "../constants";
import { getDisplayDuration } from "../utils";

import type { ScanResult } from "../types";

export type PresensiMode = "hadir" | "izin";

type UseCheckinProcessorOptions = {
  kegiatanId: number;
  kegiatanSesiId: number | null;
  presensiMode: PresensiMode;
  onPlaySound?: (success: boolean) => void;
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function useCheckinProcessor({
  kegiatanId,
  kegiatanSesiId,
  presensiMode,
  onPlaySound,
}: UseCheckinProcessorOptions) {
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const mountedRef = useRef(false);
  const processingRef = useRef(false);

  const lastScannedQRRef = useRef<string | null>(null);
  const lastScannedAtRef = useRef(0);

  const resultTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pendingContextRef = useRef(false);

  const clearResultTimeout = useCallback(() => {
    if (resultTimeoutRef.current !== null) {
      clearTimeout(resultTimeoutRef.current);
      resultTimeoutRef.current = null;
    }
  }, []);

  const releaseProcessing = useCallback(() => {
    processingRef.current = false;

    if (mountedRef.current) {
      setIsProcessing(false);
    }
  }, []);

  const resetScanState = useCallback(() => {
    clearResultTimeout();

    setResult(null);
    setError(null);

    lastScannedQRRef.current = null;
    lastScannedAtRef.current = 0;

    pendingContextRef.current = false;

    releaseProcessing();
  }, [clearResultTimeout, releaseProcessing]);

  const showResult = useCallback(
    (scanResult: ScanResult) => {
      if (!mountedRef.current) return;

      setResult(scanResult);
      setError(scanResult.success ? null : scanResult.message);

      clearResultTimeout();

      resultTimeoutRef.current = setTimeout(() => {
        if (!mountedRef.current) return;

        setResult(null);
        setError(null);

        resultTimeoutRef.current = null;
        lastScannedAtRef.current = Date.now();

        if (pendingContextRef.current) {
          resetScanState();
          return;
        }

        releaseProcessing();
      }, getDisplayDuration(scanResult));
    },
    [clearResultTimeout, releaseProcessing, resetScanState],
  );

  const processQR = useCallback(
    async (
      rawText: string,
      options?: { validatePrefix?: boolean },
    ): Promise<boolean> => {
      if (
        !mountedRef.current ||
        processingRef.current ||
        pendingContextRef.current
      ) {
        return false;
      }

      const qrText = rawText.trim();

      if (!qrText) {
        console.warn("[SIKEMA QR] Payload kosong.");
        return false;
      }

      // ==========================================
      // 1. DEBUG PAYLOAD QR
      // ==========================================

      const matchedPrefix = MUDA_MUDI_QR_PREFIX.find((prefix) =>
        qrText.startsWith(prefix),
      );

      const qrId = matchedPrefix ? qrText.slice(matchedPrefix.length) : "";

      console.group("[SIKEMA QR DEBUG]");
      console.log("Payload asli:", JSON.stringify(rawText));
      console.log("Payload trim:", JSON.stringify(qrText));
      console.log("Panjang payload:", qrText.length);
      console.log("Prefix ditemukan:", matchedPrefix ?? "TIDAK COCOK");
      console.log("QR ID:", qrId);
      console.log("Panjang QR ID:", qrId.length);
      console.log("UUID valid:", UUID_REGEX.test(qrId));
      console.log("Kegiatan ID:", kegiatanId);
      console.log("Sesi ID:", kegiatanSesiId);
      console.log("Mode:", presensiMode);
      console.groupEnd();

      // ==========================================
      // 2. VALIDASI PREFIX
      // ==========================================

      const shouldValidatePrefix = options?.validatePrefix ?? true;

      if (shouldValidatePrefix && !matchedPrefix) {
        processingRef.current = true;
        setIsProcessing(true);

        onPlaySound?.(false);

        showResult({
          success: false,
          type: "invalid_qr",
          message: "Format QR Code tidak sesuai sistem Generus.",
        });

        return false;
      }

      // ==========================================
      // 3. CEK SCAN COOLDOWN
      // ==========================================

      const now = Date.now();

      if (
        lastScannedQRRef.current === qrText &&
        now - lastScannedAtRef.current < SCAN_COOLDOWN
      ) {
        return false;
      }

      // ==========================================
      // 4. MULAI PROSES PRESENSI
      // ==========================================

      processingRef.current = true;
      setIsProcessing(true);

      lastScannedQRRef.current = qrText;
      lastScannedAtRef.current = now;

      setError(null);

      try {
        const scanResult = (await scanMudamudiQR(
          qrText,
          kegiatanId,
          kegiatanSesiId,
          presensiMode,
        )) as ScanResult;

        // ==========================================
        // 5. DEBUG HASIL BACKEND
        // ==========================================

        console.group("[SIKEMA BACKEND RESULT]");
        console.log("QR:", qrText);
        console.log("Success:", scanResult.success);
        console.log("Type:", scanResult.type);
        console.log("Message:", scanResult.message);
        console.log("Kategori:", scanResult.kategori ?? "-");
        console.log("Sie:", scanResult.sie ?? "-");
        console.log("Muda-Mudi:", scanResult.mudamudi ?? "-");
        console.log("Kegiatan:", scanResult.kegiatan?.nama ?? "-");
        console.log("Full result:", scanResult);
        console.groupEnd();

        if (!mountedRef.current) return false;

        onPlaySound?.(scanResult.success);

        // Tampilkan hasil asli dari backend.
        showResult(scanResult);

        return scanResult.success;
      } catch (err) {
        console.error("[SIKEMA BACKEND ERROR]", {
          qrText,
          kegiatanId,
          kegiatanSesiId,
          presensiMode,
          error: err,
        });

        if (!mountedRef.current) return false;

        onPlaySound?.(false);

        const message =
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat memproses presensi.";

        showResult({
          success: false,
          type: "database_error",
          message,
        });

        return false;
      }
    },
    [kegiatanId, kegiatanSesiId, presensiMode, onPlaySound, showResult],
  );

  const resetState = useCallback(() => {
    // Jangan menghapus proses scan yang sedang berjalan.
    // Reset akan dijalankan setelah hasil scan selesai ditampilkan.
    if (processingRef.current) {
      pendingContextRef.current = true;
      return;
    }

    resetScanState();
  }, [resetScanState]);

  // ==========================================
  // 6. RESET KETIKA KONTEKS BERUBAH
  // ==========================================

  useEffect(() => {
    if (!mountedRef.current) return;

    resetState();
  }, [kegiatanId, kegiatanSesiId, presensiMode, resetState]);

  // ==========================================
  // 7. MOUNT / UNMOUNT
  // ==========================================

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      clearResultTimeout();

      processingRef.current = false;
      pendingContextRef.current = false;
    };
  }, [clearResultTimeout]);

  // ==========================================
  // 8. PROSES RESET YANG TERTUNDA
  // ==========================================

  useEffect(() => {
    if (!pendingContextRef.current || processingRef.current) {
      return;
    }

    resetScanState();
  }, [kegiatanId, kegiatanSesiId, presensiMode, resetScanState]);

  return {
    result,
    error,
    isProcessing,
    processQR,
    resetState,
  };
}
