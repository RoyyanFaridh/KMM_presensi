"use client";

import type { Mudamudi } from "../../types";
import MudamudiQRCard from "../../../../components/mudamudi/qr/MudamudiQRCard";

import {
  type ExportQROptions,
  exportQRZip,
  getActiveScopedQRData,
  getSafeFolderName,
} from "./shared";

function getFolderPath(item: Mudamudi): string {
  const desa = getSafeFolderName(item.desa, "Tanpa Desa");
  const kelompok = getSafeFolderName(item.kelompok, "Tanpa Kelompok");

  return `Umum/${desa}/${kelompok}`;
}

function getFolderName(item: Mudamudi): string {
  return getSafeFolderName(item.kelompok, "Tanpa Kelompok");
}

export async function exportUmumQR({
  data,
  adminDesa,
}: ExportQROptions): Promise<void> {
  const scopedData = getActiveScopedQRData(data, adminDesa).filter(
    (item) => item.asal_peserta === "Umum",
  );

  if (scopedData.length === 0) {
    throw new Error("Tidak ada data Generus Umum yang dapat diekspor.");
  }

  await exportQRZip(scopedData, {
    folderPath: getFolderPath,
    folderName: getFolderName,
    zipFileName: "QR-Generus-Umum",
    cardComponent: MudamudiQRCard,
  });
}
