import {
  FAILURE_FALLBACK,
  FAILURE_META,
  FAILURE_DISPLAY_DURATION,
  RESULT_DISPLAY_DURATION,
  STATUS_META,
} from "../constants";
import type { FailureMeta, ScanResult } from "../types";

export function getFailureMeta(type: string | undefined): FailureMeta {
  const meta = type
    ? (FAILURE_META as Record<string, FailureMeta>)[type.trim().toLowerCase()]
    : undefined;

  if (!meta) {
    console.warn("[CheckinScanner] Jenis hasil scan tidak dikenal:", type);
    return FAILURE_FALLBACK;
  }

  return meta;
}

export function getStatusMeta(status: string | undefined) {
  if (!status) {
    return null;
  }

  const meta = (STATUS_META as Record<string, { label: string; chip: string }>)[
    status.trim().toLowerCase()
  ];

  if (!meta) {
    console.warn("[CheckinScanner] Status presensi tidak dikenal:", status);
    return null;
  }

  return meta;
}

export function getDisplayDuration(result: ScanResult) {
  return result.success ? RESULT_DISPLAY_DURATION : FAILURE_DISPLAY_DURATION;
}

export function formatWaktu(value: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(new Date(value));
  } catch {
    return value;
  }
}
