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

  const scanContextRef = useRef({
    kegiatanId,
    kegiatanSesiId,
    presensiMode,
  });

  const pendingContextRef = useRef(false);

  scanContextRef.current = {
    kegiatanId,
    kegiatanSesiId,
    presensiMode,
  };

  const clearResultTimeout = useCallback(() => {
    if (resultTimeoutRef.current) {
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

  const showResult = useCallback(
    (scanResult: ScanResult) => {
      if (!mountedRef.current) return;

      setResult(scanResult);
      clearResultTimeout();

      resultTimeoutRef.current = setTimeout(() => {
        if (!mountedRef.current) return;

        setResult(null);
        lastScannedAtRef.current = Date.now();
        resultTimeoutRef.current = null;
        releaseProcessing();
      }, getDisplayDuration(scanResult));
    },
    [clearResultTimeout, releaseProcessing],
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

      const scanContext = {
        kegiatanId,
        kegiatanSesiId,
        presensiMode,
      };

      processingRef.current = true;
      setIsProcessing(true);
      lastScannedQRRef.current = qrText;
      lastScannedAtRef.current = now;
      setError(null);

      try {
        const scanResult = (await scanMudamudiQR(
          qrText,
          scanContext.kegiatanId,
          scanContext.kegiatanSesiId,
          scanContext.presensiMode,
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
    [kegiatanId, kegiatanSesiId, presensiMode, onPlaySound, showResult],
  );

  const resetState = useCallback(() => {
    if (processingRef.current) {
      pendingContextRef.current = true;
      return;
    }

    clearResultTimeout();
    setResult(null);
    setError(null);
    lastScannedQRRef.current = null;
    lastScannedAtRef.current = 0;
    processingRef.current = false;
    pendingContextRef.current = false;
    setIsProcessing(false);
  }, [clearResultTimeout]);

  useEffect(() => {
    if (!mountedRef.current) return;

    resetState();
  }, [kegiatanId, kegiatanSesiId, presensiMode, resetState]);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      clearResultTimeout();
      processingRef.current = false;
      pendingContextRef.current = false;
    };
  }, [clearResultTimeout]);

  useEffect(() => {
    if (!pendingContextRef.current || processingRef.current) return;

    clearResultTimeout();
    setResult(null);
    setError(null);
    lastScannedQRRef.current = null;
    lastScannedAtRef.current = 0;
    pendingContextRef.current = false;
    setIsProcessing(false);
  }, [kegiatanId, kegiatanSesiId, presensiMode, clearResultTimeout]);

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
