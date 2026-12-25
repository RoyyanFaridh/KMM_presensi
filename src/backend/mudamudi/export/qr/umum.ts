"use client";

import type { Mudamudi } from "../../types";
import MudamudiQRCard from "../../../../components/mudamudi/qr/MudamudiQRCard";

import {
  type ExportQROptions,
  exportQRZip,
  getActiveScopedQRData,
} from "./shared";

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
    zipFileName: "QR-Generus-Umum",
    cardComponent: MudamudiQRCard,
  });
}
