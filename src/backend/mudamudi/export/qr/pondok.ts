"use client";

import type { Mudamudi } from "../../types";
import PondokQRCard from "../../../../components/mudamudi/qr/PondokQRCard";

import {
  type ExportQROptions,
  exportQRZip,
  getActiveScopedQRData,
  getSafeFolderName,
} from "./shared";

function getFolderPath(item: Mudamudi): string {
  const kelas = getSafeFolderName(item.kelas, "Tanpa Kelas");

  return `Pondok/${kelas}`;
}

function getFolderName(item: Mudamudi): string {
  return getSafeFolderName(item.kelas, "Tanpa Kelas");
}

export async function exportPondokQR({
  data,
  adminDesa,
}: ExportQROptions): Promise<void> {
  if (adminDesa !== null) {
    throw new Error("Anda tidak memiliki akses untuk mengekspor QR Pondok.");
  }

  const scopedData = getActiveScopedQRData(data, adminDesa).filter(
    (item) => item.asal_peserta === "Pondok",
  );

  if (scopedData.length === 0) {
    throw new Error("Tidak ada data Pondok yang dapat diekspor.");
  }

  await exportQRZip(scopedData, {
    folderPath: getFolderPath,
    folderName: getFolderName,
    zipFileName: "QR-Generus-Pondok",
    cardComponent: PondokQRCard,
  });
}
