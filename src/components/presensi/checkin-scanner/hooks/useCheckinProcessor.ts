"use client";

import { useEffect, useRef, useState } from "react";
import { scanMudamudiQR } from "../../../../backend/presensi/public";
import { MUDA_MUDI_QR_PREFIX, SCAN_COOLDOWN } from "../constants";
import { getDisplayDuration } from "../utils";
import type { ScanResult } from "../types";

type UseCheckinProcessorOptions = {
  kegiatanId: number;
  onPlaySound?: (success: boolean) => void;
};

export function useCheckinProcessor({
  kegiatanId,
  onPlaySound,
}: UseCheckinProcessorOptions) {
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const mountedRef = useRef(true);
  const processingRef = useRef(false);
  const lastScannedQRRef = useRef<string | null>(null);
  const lastScannedAtRef = useRef(0);
  const resultTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearResultTimeout = () => {
    if (resultTimeoutRef.current) {
      clearTimeout(resultTimeoutRef.current);
      resultTimeoutRef.current = null;
    }
  };

  const showResult = (scanResult: ScanResult) => {
    setResult(scanResult);
    clearResultTimeout();

    resultTimeoutRef.current = setTimeout(() => {
      if (!mountedRef.current) {
        return;
      }

      setResult(null);

      // QR yang sama tetap terkena cooldown.
      // QR berbeda dapat langsung diproses setelah hasil ditutup.
      lastScannedAtRef.current = Date.now();
      processingRef.current = false;
      setIsProcessing(false);
      resultTimeoutRef.current = null;
    }, getDisplayDuration(scanResult));
  };

  const processQR = async (
    rawText: string,
    options?: { validatePrefix?: boolean },
  ): Promise<boolean> => {
    if (!mountedRef.current || processingRef.current) {
      return false;
    }

    const qrText = rawText.trim();
    if (!qrText) {
      return false;
    }

    const shouldValidatePrefix = options?.validatePrefix ?? true;

    // Untuk Scanner Manual dan Alat, pastikan format QR valid
    if (shouldValidatePrefix && !qrText.startsWith(MUDA_MUDI_QR_PREFIX)) {
      // Jika format sama sekali bukan prefix muda mudi tapi user scan dari scanner
      // Untuk scanner alat/manual, berikan invalid_qr result agar ada feedback
      processingRef.current = true;
      setIsProcessing(true);
      if (onPlaySound) onPlaySound(false);
      showResult({
        success: false,
        type: "invalid_qr",
        message: "Format QR Code tidak sesuai sistem Generus.",
      });
      return false;
    }

    const now = Date.now();

    // Cooldown hanya berlaku untuk QR yang sama
    if (
      lastScannedQRRef.current === qrText &&
      now - lastScannedAtRef.current < SCAN_COOLDOWN
    ) {
      return false;
    }

    processingRef.current = true;
    setIsProcessing(true);
    lastScannedQRRef.current = qrText;
    lastScannedAtRef.current = now;
    setError(null);

    try {
      const scanResult = (await scanMudamudiQR(
        qrText,
        kegiatanId,
      )) as ScanResult;

      if (!mountedRef.current) {
        return false;
      }

      if (onPlaySound) {
        onPlaySound(scanResult.success);
      }

      showResult(scanResult);
      return scanResult.success;
    } catch (err) {
      console.error("[CheckinScanner] Scan error:", err);

      if (!mountedRef.current) {
        return false;
      }

      if (onPlaySound) {
        onPlaySound(false);
      }

      showResult({
        success: false,
        type: "database_error",
        message: "Terjadi kesalahan saat memproses presensi.",
      });
      return false;
    }
  };

  const resetState = () => {
    clearResultTimeout();
    setResult(null);
    setError(null);
    processingRef.current = false;
    setIsProcessing(false);
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearResultTimeout();
      processingRef.current = false;
    };
  }, []);

  return {
    result,
    error,
    isProcessing,
    setError,
    processQR,
    resetState,
    processingRef,
  };
}
