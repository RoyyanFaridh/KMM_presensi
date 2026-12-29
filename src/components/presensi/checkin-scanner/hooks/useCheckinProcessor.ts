"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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

  const clearResultTimeout = useCallback(() => {
    if (resultTimeoutRef.current) {
      clearTimeout(resultTimeoutRef.current);
      resultTimeoutRef.current = null;
    }
  }, []);

  const showResult = useCallback(
    (scanResult: ScanResult) => {
      setResult(scanResult);
      clearResultTimeout();

      resultTimeoutRef.current = setTimeout(() => {
        if (!mountedRef.current) return;

        setResult(null);
        lastScannedAtRef.current = Date.now();
        processingRef.current = false;
        setIsProcessing(false);
        resultTimeoutRef.current = null;
      }, getDisplayDuration(scanResult));
    },
    [clearResultTimeout],
  );

  const processQR = useCallback(
    async (
      rawText: string,
      options?: { validatePrefix?: boolean },
    ): Promise<boolean> => {
      if (!mountedRef.current || processingRef.current) {
        return false;
      }

      const qrText = rawText.trim();

      if (!qrText) return false;

      const shouldValidatePrefix = options?.validatePrefix ?? true;

      if (
        shouldValidatePrefix &&
        !MUDA_MUDI_QR_PREFIX.some((prefix) => qrText.startsWith(prefix))
      ) {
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

      const now = Date.now();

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

        if (!mountedRef.current) return false;

        onPlaySound?.(scanResult.success);
        showResult(scanResult);

        return scanResult.success;
      } catch (err) {
        console.error("[useCheckinProcessor] Scan error:", err);

        if (!mountedRef.current) return false;

        onPlaySound?.(false);

        showResult({
          success: false,
          type: "database_error",
          message: "Terjadi kesalahan saat memproses presensi.",
        });

        return false;
      }
    },
    [kegiatanId, onPlaySound, showResult],
  );

  const resetState = useCallback(() => {
    clearResultTimeout();
    setResult(null);
    setError(null);
    processingRef.current = false;
    setIsProcessing(false);
  }, [clearResultTimeout]);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      clearResultTimeout();
      processingRef.current = false;
    };
  }, [clearResultTimeout]);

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
