"use client";

import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { toPng } from "html-to-image";
import JSZip from "jszip";

import type { Mudamudi } from "./types";
import { toTitleCase } from "./format";
import MudamudiQRCard from "../../components/mudamudi/MudamudiQRCard";

type ExportQROptions = {
  data: Mudamudi[];
  adminDesa: string | null;
};

const CARD_WIDTH = 220;
const CARD_HEIGHT = 340;
const EXPORT_SCALE = 4;

function sanitizeFileName(value: string): string {
  return value
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, "")
    .replace(/\s+/g, " ")
    .replace(/[. ]+$/g, "");
}

function getTimestamp(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");

  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
    now.getDate(),
  )}_${pad(now.getHours())}-${pad(now.getMinutes())}`;
}

function uniqueFileName(baseName: string, usedNames: Set<string>): string {
  if (!usedNames.has(baseName)) {
    usedNames.add(baseName);
    return baseName;
  }

  const extensionIndex = baseName.lastIndexOf(".");
  const name =
    extensionIndex >= 0 ? baseName.slice(0, extensionIndex) : baseName;
  const extension = extensionIndex >= 0 ? baseName.slice(extensionIndex) : "";

  let counter = 2;
  let candidate = `${name}_${counter}${extension}`;

  while (usedNames.has(candidate)) {
    counter += 1;
    candidate = `${name}_${counter}${extension}`;
  }

  usedNames.add(candidate);
  return candidate;
}

async function waitForImages(element: HTMLElement): Promise<void> {
  const images = Array.from(element.querySelectorAll("img"));

  await Promise.all(
    images.map(async (image) => {
      if (image.complete) {
        if (image.naturalWidth > 0) {
          try {
            await image.decode();
          } catch {
            return;
          }
        }

        return;
      }

      await new Promise<void>((resolve) => {
        image.onload = () => resolve();
        image.onerror = () => resolve();
      });
    }),
  );
}

async function waitForRender(): Promise<void> {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve());
    });
  });
}

/**
 * Membuat struktur folder berdasarkan asal peserta.
 *
 * Umum:
 * Umum/Desa/Kelompok/
 *
 * Pondok:
 * Pondok/Kelas/
 */
function getFolderPath(item: Mudamudi): string {
  const asalPeserta = item.asal_peserta;

  if (asalPeserta === "Pondok") {
    const kelas =
      sanitizeFileName(item.kelas || "Tanpa Kelas") || "Tanpa Kelas";

    return `Pondok/${kelas}`;
  }

  const desa = sanitizeFileName(item.desa || "Tanpa Desa") || "Tanpa Desa";

  const kelompok =
    sanitizeFileName(item.kelompok || "Tanpa Kelompok") || "Tanpa Kelompok";

  return `Umum/${desa}/${kelompok}`;
}

/**
 * Membuat nama file berdasarkan nama peserta.
 */
function getFileName(
  item: Mudamudi,
  folderName: string,
  usedNames: Set<string>,
): string {
  const safeName = sanitizeFileName(toTitleCase(item.nama)) || "Generus";

  const baseName = `QR_${safeName}_${folderName}.png`;

  return uniqueFileName(baseName, usedNames);
}

export async function exportMudamudiQR({
  data,
  adminDesa,
}: ExportQROptions): Promise<void> {
  // Hanya mengambil peserta aktif.
  const activeData = data.filter((item) => !item.deleted_at);

  // Admin desa hanya dapat mengekspor peserta dari desanya.
  // Admin daerah dapat mengekspor semua peserta, termasuk Pondok.
  const scopedData = adminDesa
    ? activeData.filter((item) => item.desa === adminDesa)
    : activeData;

  if (scopedData.length === 0) {
    throw new Error("Tidak ada data yang dapat diekspor.");
  }

  const zip = new JSZip();
  const container = document.createElement("div");

  container.style.position = "fixed";
  container.style.left = "-10000px";
  container.style.top = "0";
  container.style.width = `${CARD_WIDTH}px`;
  container.style.height = `${CARD_HEIGHT}px`;
  container.style.overflow = "hidden";

  document.body.appendChild(container);

  // Mencegah nama file duplikat dalam folder yang sama.
  const usedNamesByFolder = new Map<string, Set<string>>();

  try {
    await document.fonts.ready;

    for (const item of scopedData) {
      if (!item.qr_id) {
        throw new Error(`QR ID tidak tersedia untuk anggota ${item.nama}.`);
      }

      const folderPath = getFolderPath(item);
      const folder = zip.folder(folderPath);

      if (!folder) {
        throw new Error(`Gagal membuat folder ${folderPath}.`);
      }

      let usedNames = usedNamesByFolder.get(folderPath);

      if (!usedNames) {
        usedNames = new Set<string>();
        usedNamesByFolder.set(folderPath, usedNames);
      }

      const folderName =
        item.asal_peserta === "Pondok"
          ? sanitizeFileName(item.kelas || "Tanpa Kelas") || "Tanpa Kelas"
          : sanitizeFileName(item.kelompok || "Tanpa Kelompok") ||
            "Tanpa Kelompok";

      const fileName = getFileName(item, folderName, usedNames);

      const root = createRoot(container);

      try {
        flushSync(() => {
          root.render(
            createElement(MudamudiQRCard, {
              data: item,
              className: "h-[340px] w-[220px] max-w-none shrink-0",
            }),
          );
        });

        await waitForRender();
        await waitForImages(container);

        const card = container.firstElementChild;

        if (!(card instanceof HTMLElement)) {
          throw new Error(`Gagal menyiapkan kartu QR untuk ${item.nama}.`);
        }

        const rect = card.getBoundingClientRect();

        if (
          Math.round(rect.width) !== CARD_WIDTH ||
          Math.round(rect.height) !== CARD_HEIGHT
        ) {
          throw new Error(
            `Ukuran kartu QR ${item.nama} tidak sesuai. Ukuran aktual: ${Math.round(
              rect.width,
            )} × ${Math.round(rect.height)} px.`,
          );
        }

        const dataUrl = await toPng(card, {
          pixelRatio: EXPORT_SCALE,
          backgroundColor: "#FFFFFF",
          cacheBust: true,
        });

        const response = await fetch(dataUrl);

        if (!response.ok) {
          throw new Error(`Gagal mengubah kartu QR ${item.nama} menjadi PNG.`);
        }

        const blob = await response.blob();

        folder.file(fileName, blob);
      } finally {
        root.unmount();
        container.replaceChildren();
      }
    }

    const zipBlob = await zip.generateAsync({
      type: "blob",
      compression: "DEFLATE",
      compressionOptions: {
        level: 6,
      },
    });

    const url = URL.createObjectURL(zipBlob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `QR-Generus_${getTimestamp()}.zip`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  } finally {
    container.remove();
  }
}
