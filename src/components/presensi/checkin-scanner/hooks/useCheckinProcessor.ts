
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

    const matchedPrefix = MUDA_MUDI_QR_PREFIX.find((prefix) =>
      qrText.startsWith(prefix),
    );

    console.group("[SIKEMA QR DEBUG]");
    console.log("Raw QR:", JSON.stringify(rawText));
    console.log("Normalized QR:", JSON.stringify(qrText));
    console.log("QR Length:", qrText.length);
    console.log("Allowed Prefixes:", MUDA_MUDI_QR_PREFIX);
    console.log("Matched Prefix:", matchedPrefix ?? null);
    console.log("Validate Prefix:", shouldValidatePrefix);
    console.log("Prefix Valid:", Boolean(matchedPrefix));
    console.groupEnd();

    const isValidPrefix = Boolean(matchedPrefix);

    if (shouldValidatePrefix && !isValidPrefix) {
      processingRef.current = true;
      setIsProcessing(true);

      if (onPlaySound) {
        onPlaySound(false);
      }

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
      console.log("[SIKEMA QR] Mengirim QR ke backend...");

      const scanResult = (await scanMudamudiQR(
        qrText,
        kegiatanId,
      )) as ScanResult;

      if (!mountedRef.current) {
        return false;
      }

      console.log("[SIKEMA QR BACKEND RESULT]", scanResult);

      if (onPlaySound) {
        onPlaySound(scanResult.success);
      }

      showResult(scanResult);

      return scanResult.success;
    } catch (err) {
      console.error("[SIKEMA QR ERROR]", err);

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
