"use client";

import { createElement, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { toPng } from "html-to-image";
import JSZip from "jszip";

import type { Mudamudi } from "../../types";
import { toTitleCase } from "../../format";

export type ExportQROptions = {
  data: Mudamudi[];
  adminDesa: string | null;
};

export type QRCardProps = {
  data: Mudamudi;
  className?: string;
};

export type QRExportConfig = {
  zipFileName: string;
  cardComponent: ComponentType<QRCardProps>;
  folderPath?: (item: Mudamudi) => string;
  folderName?: (item: Mudamudi) => string;
};

const CARD_WIDTH = 220;
const CARD_HEIGHT = 340;
const EXPORT_SCALE = 8;

const CARD_CLASS_NAME = "h-[340px] w-[220px] max-w-none shrink-0";

export function getActiveScopedQRData(
  data: Mudamudi[],
  adminDesa: string | null,
): Mudamudi[] {
  const activeData = data.filter((item) => !item.deleted_at);

  if (adminDesa !== null) {
    return activeData.filter(
      (item) => item.asal_peserta === "Umum" && item.desa === adminDesa,
    );
  }

  return activeData;
}

export function sanitizeFileName(value: string): string {
  return value
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, "")
    .replace(/\s+/g, " ")
    .replace(/[. ]+$/g, "");
}

export function getSafeFolderName(
  value: string | null | undefined,
  fallback: string,
): string {
  return sanitizeFileName(value || fallback) || fallback;
}

function getGenderFolder(item: Mudamudi): string {
  const gender = item.jenis_kelamin?.trim().toLowerCase();

  if (gender === "laki-laki") return "Laki-laki";
  if (gender === "perempuan") return "Perempuan";

  return "Tidak Diketahui";
}

function getQRFolderPath(item: Mudamudi): string {
  const genderFolder = getGenderFolder(item);

  if (item.asal_peserta === "Pondok") {
    const kelas = item.kelas?.trim().toLowerCase();

    const pondokFolder =
      kelas === "santri"
        ? "Santri"
        : kelas === "pelajar"
          ? "Pelajar"
          : "Lainnya";

    return ["Pondok", pondokFolder, genderFolder]
      .map((value) => sanitizeFileName(value))
      .join("/");
  }

  const desaFolder = getSafeFolderName(item.desa, "Tanpa Desa");
  const kelompokFolder = getSafeFolderName(item.kelompok, "Tanpa Kelompok");

  return ["Umum", desaFolder, kelompokFolder, genderFolder]
    .map((value) => sanitizeFileName(value))
    .join("/");
}

export function getTimestamp(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");

  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
    now.getDate(),
  )}_${pad(now.getHours())}-${pad(now.getMinutes())}`;
}

export function uniqueFileName(
  baseName: string,
  usedNames: Set<string>,
): string {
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

function createRenderContainer(): HTMLDivElement {
  const container = document.createElement("div");

  container.style.position = "fixed";
  container.style.left = "-10000px";
  container.style.top = "0";
  container.style.width = `${CARD_WIDTH}px`;
  container.style.height = `${CARD_HEIGHT}px`;
  container.style.overflow = "hidden";

  document.body.appendChild(container);

  return container;
}

async function renderQRCard(
  item: Mudamudi,
  container: HTMLElement,
  CardComponent: ComponentType<QRCardProps>,
): Promise<Blob> {
  const root = createRoot(container);

  try {
    flushSync(() => {
      root.render(
        createElement(CardComponent, {
          data: item,
          className: CARD_CLASS_NAME,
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

    return await response.blob();
  } finally {
    root.unmount();
    container.replaceChildren();
  }
}

export async function exportQRZip(
  data: Mudamudi[],
  config: QRExportConfig,
): Promise<void> {
  if (data.length === 0) {
    throw new Error("Tidak ada data yang dapat diekspor.");
  }

  const zip = new JSZip();
  const container = createRenderContainer();
  const usedNamesByFolder = new Map<string, Set<string>>();

  try {
    await document.fonts.ready;

    for (const item of data) {
      if (!item.qr_id) {
        throw new Error(`QR ID tidak tersedia untuk anggota ${item.nama}.`);
      }

      const folderPath = getQRFolderPath(item);
      const folder = zip.folder(folderPath);

      if (!folder) {
        throw new Error(`Gagal membuat folder ${folderPath}.`);
      }

      let usedNames = usedNamesByFolder.get(folderPath);

      if (!usedNames) {
        usedNames = new Set<string>();
        usedNamesByFolder.set(folderPath, usedNames);
      }

      const safeName = sanitizeFileName(toTitleCase(item.nama)) || "Generus";

      const baseName = `QR_${safeName}.png`;
      const fileName = uniqueFileName(baseName, usedNames);

      const blob = await renderQRCard(item, container, config.cardComponent);

      folder.file(fileName, blob);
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
    link.download = `${config.zipFileName}_${getTimestamp()}.zip`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  } finally {
    container.remove();
  }
}
