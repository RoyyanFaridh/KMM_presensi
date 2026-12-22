import {
  AlignmentType,
  BorderStyle,
  Document,
  HeightRule,
  Packer,
  PageOrientation,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from "docx";

import { RekapitulasiBeritaAcara } from "./beritaAcaraData";

export type BeritaAcaraKegiatan = {
  nama: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  lokasi: string;
};

export type PemateriRow = {
  waktu: string;
  materi: string;
  petugas: string;
  keterangan: string;
};

export type BeritaAcaraFormData = {
  pembawaAcara: string;
  petugas: string;
  kyaiDesa: string;
  jabatanKyai: string;
  pemateriList: PemateriRow[];
  infaqAmplop: number;
  infaqPpg: number;
  infaqPresensi: number;
  totalInfaq: number;
};

const NAMA_HARI = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
];

const FONT_FAMILY = "Times New Roman";
const FONT_SIZE_TITLE = 28;
const FONT_SIZE_HEADING = 22;
const FONT_SIZE_BODY = 22;
const FONT_SIZE_TABLE_HEADER = 19;
const FONT_SIZE_TABLE_DATA = 19;
const FONT_SIZE_PEMATERI = 20;

const tableBorder = {
  top: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
  left: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
  right: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
  insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
  insideVertical: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
};

const noBorder = {
  top: { style: BorderStyle.NONE, size: 0, color: "auto" },
  bottom: { style: BorderStyle.NONE, size: 0, color: "auto" },
  left: { style: BorderStyle.NONE, size: 0, color: "auto" },
  right: { style: BorderStyle.NONE, size: 0, color: "auto" },
  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: "auto" },
  insideVertical: { style: BorderStyle.NONE, size: 0, color: "auto" },
};

const underlineBorder = {
  top: { style: BorderStyle.NONE, size: 0, color: "auto" },
  bottom: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
  left: { style: BorderStyle.NONE, size: 0, color: "auto" },
  right: { style: BorderStyle.NONE, size: 0, color: "auto" },
  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: "auto" },
  insideVertical: { style: BorderStyle.NONE, size: 0, color: "auto" },
};

const cellMarginsRekap = {
  top: 60,
  bottom: 60,
  left: 60,
  right: 60,
};

const cellMarginsPemateri = {
  top: 60,
  bottom: 60,
  left: 80,
  right: 80,
};

type CellOptions = {
  text: string;
  width?: number;
  alignment?: (typeof AlignmentType)[keyof typeof AlignmentType];
  bold?: boolean;
  fontSize?: number;
  borders?: typeof tableBorder | typeof noBorder | typeof underlineBorder;
  margins?: {
    top: number;
    bottom: number;
    left: number;
    right: number;
  };
  shading?: string;
  verticalAlign?: "top" | "center" | "bottom";
  columnSpan?: number;
  rowSpan?: number;
};

function createCell({
  text,
  width,
  alignment = AlignmentType.CENTER,
  bold = false,
  fontSize = FONT_SIZE_TABLE_DATA,
  borders = tableBorder,
  margins = cellMarginsRekap,
  shading,
  verticalAlign = VerticalAlign.CENTER,
  columnSpan,
  rowSpan,
}: CellOptions): TableCell {
  return new TableCell({
    ...(width !== undefined && {
      width: { size: width, type: WidthType.PERCENTAGE },
    }),
    ...(columnSpan !== undefined && { columnSpan }),
    ...(rowSpan !== undefined && { rowSpan }),
    borders,
    margins,
    verticalAlign,
    ...(shading && { shading: { fill: shading } }),
    children: [
      new Paragraph({
        alignment,
        children: [
          new TextRun({
            text,
            bold,
            font: FONT_FAMILY,
            size: fontSize,
          }),
        ],
      }),
    ],
  });
}

function createInfoRow(label: string, value: string): TableRow {
  return new TableRow({
    cantSplit: true,
    children: [
      new TableCell({
        width: { size: 20, type: WidthType.PERCENTAGE },
        borders: noBorder,
        margins: { top: 25, bottom: 25, left: 0, right: 40 },
        verticalAlign: VerticalAlign.CENTER,
        children: [
          new Paragraph({
            alignment: AlignmentType.LEFT,
            children: [
              new TextRun({
                text: label,
                bold: true,
                font: FONT_FAMILY,
                size: FONT_SIZE_BODY,
              }),
            ],
          }),
        ],
      }),
      new TableCell({
        width: { size: 3, type: WidthType.PERCENTAGE },
        borders: noBorder,
        margins: { top: 25, bottom: 25, left: 0, right: 40 },
        verticalAlign: VerticalAlign.CENTER,
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: ":",
                bold: true,
                font: FONT_FAMILY,
                size: FONT_SIZE_BODY,
              }),
            ],
          }),
        ],
      }),
      new TableCell({
        width: { size: 77, type: WidthType.PERCENTAGE },
        borders: noBorder,
        margins: { top: 25, bottom: 25, left: 0, right: 0 },
        verticalAlign: VerticalAlign.CENTER,
        children: [
          new Paragraph({
            alignment: AlignmentType.LEFT,
            children: [
              new TextRun({
                text: value || "-",
                font: FONT_FAMILY,
                size: FONT_SIZE_BODY,
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

function createRekapHeaderCell(
  text: string,
  width: number,
  options: {
    columnSpan?: number;
    rowSpan?: number;
  } = {},
): TableCell {
  return createCell({
    text,
    width,
    bold: true,
    fontSize: FONT_SIZE_TABLE_HEADER,
    shading: "F3F4F6",
    ...options,
  });
}

type RekapData = {
  hadirPutra: number;
  hadirPutri: number;
  totalHadir: number;
  izinPutra: number;
  izinPutri: number;
  wajibPutra: number;
  wajibPutri: number;
  persentaseText: string;
};

type JenisRekapRow = "desa" | "kelompok" | "pondok" | "mt";

function createRekapDataRow(
  nomor: string,
  nama: string,
  data: RekapData,
  jenis: JenisRekapRow,
): TableRow {
  const isDesa = jenis === "desa";
  const isPondok = jenis === "pondok";
  const isMT = jenis === "mt";
  const isMainRow = isDesa || isPondok || isMT;

  const shading = isMainRow
    ? isPondok
      ? "E2EFDA"
      : isMT
        ? "FFF2CC"
        : "E8EEF7"
    : undefined;

  const values = [
    nomor,
    nama,
    String(data.hadirPutra),
    String(data.hadirPutri),
    String(data.totalHadir),
    String(data.izinPutra),
    String(data.izinPutri),
    String(data.wajibPutra),
    String(data.wajibPutri),
    data.persentaseText,
  ];

  const widths = [5, 19, 8, 8, 8, 8, 8, 8, 8, 20];

  return new TableRow({
    cantSplit: true,
    children: values.map((value, index) =>
      createCell({
        text:
          jenis === "kelompok" ? (index === 1 ? `   ${value}` : value) : value,
        width: widths[index],
        alignment: index === 1 ? AlignmentType.LEFT : AlignmentType.CENTER,
        bold: isMainRow,
        fontSize: FONT_SIZE_TABLE_DATA,
        shading,
      }),
    ),
  });
}

function createRekapSectionRow(title: string): TableRow {
  return new TableRow({
    cantSplit: true,
    children: [
      createCell({
        text: title,
        width: 100,
        columnSpan: 10,
        alignment: AlignmentType.LEFT,
        bold: true,
        fontSize: FONT_SIZE_TABLE_HEADER,
        shading: "DCE6F1",
        margins: {
          top: 90,
          bottom: 90,
          left: 120,
          right: 60,
        },
      }),
    ],
  });
}

function createRekapTotalRow(rekap: RekapitulasiBeritaAcara): TableRow {
  const total = rekap.total;

  return new TableRow({
    cantSplit: true,
    children: [
      createCell({
        text: "TOTAL KESELURUHAN",
        width: 24,
        columnSpan: 2,
        bold: true,
        fontSize: FONT_SIZE_TABLE_HEADER,
        shading: "F9FAFB",
      }),
      ...[
        total.hadirPutra,
        total.hadirPutri,
        total.totalHadir,
        total.izinPutra,
        total.izinPutri,
        total.wajibPutra,
        total.wajibPutri,
      ].map((value) =>
        createCell({
          text: String(value),
          width: 8,
          bold: true,
          fontSize: FONT_SIZE_TABLE_HEADER,
          shading: "F9FAFB",
        }),
      ),
      createCell({
        text: total.persentaseText,
        width: 20,
        bold: true,
        fontSize: FONT_SIZE_TABLE_HEADER,
        shading: "F9FAFB",
      }),
    ],
  });
}

function buatRekapGabunganPondok(rekap: RekapitulasiBeritaAcara): RekapData {
  const hasil = rekap.perPondok.reduce(
    (acc, item) => ({
      hadirPutra: acc.hadirPutra + item.hadirPutra,
      hadirPutri: acc.hadirPutri + item.hadirPutri,
      totalHadir: acc.totalHadir + item.totalHadir,
      izinPutra: acc.izinPutra + item.izinPutra,
      izinPutri: acc.izinPutri + item.izinPutri,
      wajibPutra: acc.wajibPutra + item.wajibPutra,
      wajibPutri: acc.wajibPutri + item.wajibPutri,
    }),
    {
      hadirPutra: 0,
      hadirPutri: 0,
      totalHadir: 0,
      izinPutra: 0,
      izinPutri: 0,
      wajibPutra: 0,
      wajibPutri: 0,
    },
  );

  const totalHadir = hasil.hadirPutra + hasil.hadirPutri;
  const totalIzin = hasil.izinPutra + hasil.izinPutri;
  const totalWajib = hasil.wajibPutra + hasil.wajibPutri;

  const persentase =
    totalWajib > 0 ? ((totalHadir + totalIzin) / totalWajib) * 100 : 0;

  const persentaseText =
    !Number.isFinite(persentase) || persentase <= 0
      ? "0%"
      : Math.abs(persentase - Math.round(persentase)) < 0.001
        ? `${Math.round(persentase)}%`
        : `${persentase.toFixed(2).replace(".", ",")}%`;

  return {
    ...hasil,
    persentaseText,
  };
}

function createRekapTable(rekap: RekapitulasiBeritaAcara): Table {
  const headerRow1 = new TableRow({
    cantSplit: true,
    tableHeader: true,
    children: [
      createRekapHeaderCell("No.", 5, { rowSpan: 2 }),
      createRekapHeaderCell("Desa / Kelas / Kelompok", 19, {
        rowSpan: 2,
      }),
      createRekapHeaderCell("Kehadiran", 24, { columnSpan: 3 }),
      createRekapHeaderCell("Izin", 16, { columnSpan: 2 }),
      createRekapHeaderCell("Wajib Hadir", 16, { columnSpan: 2 }),
      createRekapHeaderCell("Persentase Kehadiran", 20, {
        rowSpan: 2,
      }),
    ],
  });

  const headerRow2 = new TableRow({
    cantSplit: true,
    tableHeader: true,
    children: [
      createRekapHeaderCell("Putra", 8),
      createRekapHeaderCell("Putri", 8),
      createRekapHeaderCell("Total", 8),
      createRekapHeaderCell("Putra", 8),
      createRekapHeaderCell("Putri", 8),
      createRekapHeaderCell("Putra", 8),
      createRekapHeaderCell("Putri", 8),
    ],
  });

  const dataRows: TableRow[] = [];

  let nomor = 1;

  if (rekap.perDesa.length > 0) {
    dataRows.push(createRekapSectionRow("UMUM"));

    rekap.perDesa.forEach((desa) => {
      dataRows.push(
        createRekapDataRow(String(nomor++), desa.desa, desa, "desa"),
      );

      desa.perKelompok.forEach((kelompok) => {
        dataRows.push(
          createRekapDataRow("", kelompok.kelompok, kelompok, "kelompok"),
        );
      });
    });
  }

  if (rekap.perPondok.length > 0) {
    const rekapPondok = buatRekapGabunganPondok(rekap);

    dataRows.push(
      createRekapDataRow(String(nomor++), "Pondok", rekapPondok, "pondok"),
    );

    rekap.perPondok.forEach((kelas) => {
      dataRows.push(createRekapDataRow("", kelas.kelompok, kelas, "kelompok"));
    });
  }

  if (rekap.perMT.totalWajib > 0) {
    dataRows.push(createRekapDataRow(String(nomor++), "MT", rekap.perMT, "mt"));
  }

  if (dataRows.length === 0) {
    dataRows.push(createRekapSectionRow("BELUM ADA DATA PESERTA"));
  }

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: tableBorder,
    rows: [headerRow1, headerRow2, ...dataRows, createRekapTotalRow(rekap)],
  });
}

function createPemateriTable(pemateriList: PemateriRow[]): Table {
  const validPemateri = pemateriList.filter(
    (row) =>
      row.waktu.trim() ||
      row.materi.trim() ||
      row.petugas.trim() ||
      row.keterangan.trim(),
  );

  const rowsToRender =
    validPemateri.length > 0
      ? validPemateri
      : [
          { waktu: "", materi: "", petugas: "", keterangan: "" },
          { waktu: "", materi: "", petugas: "", keterangan: "" },
        ];

  const header = new TableRow({
    cantSplit: true,
    tableHeader: true,
    children: [
      createCell({
        text: "No.",
        width: 6,
        bold: true,
        fontSize: FONT_SIZE_PEMATERI,
        shading: "F3F4F6",
        margins: cellMarginsPemateri,
      }),
      createCell({
        text: "Waktu",
        width: 16,
        bold: true,
        fontSize: FONT_SIZE_PEMATERI,
        shading: "F3F4F6",
        margins: cellMarginsPemateri,
      }),
      createCell({
        text: "Materi",
        width: 34,
        bold: true,
        fontSize: FONT_SIZE_PEMATERI,
        shading: "F3F4F6",
        margins: cellMarginsPemateri,
      }),
      createCell({
        text: "Petugas",
        width: 24,
        bold: true,
        fontSize: FONT_SIZE_PEMATERI,
        shading: "F3F4F6",
        margins: cellMarginsPemateri,
      }),
      createCell({
        text: "Keterangan",
        width: 20,
        bold: true,
        fontSize: FONT_SIZE_PEMATERI,
        shading: "F3F4F6",
        margins: cellMarginsPemateri,
      }),
    ],
  });

  const dataRows = rowsToRender.map(
    (item, index) =>
      new TableRow({
        cantSplit: true,
        children: [
          createCell({
            text: String(index + 1),
            width: 6,
            fontSize: FONT_SIZE_PEMATERI,
            margins: cellMarginsPemateri,
          }),
          createCell({
            text: item.waktu.trim() || "-",
            width: 16,
            fontSize: FONT_SIZE_PEMATERI,
            margins: cellMarginsPemateri,
          }),
          createCell({
            text: item.materi.trim() || "-",
            width: 34,
            alignment: AlignmentType.LEFT,
            fontSize: FONT_SIZE_PEMATERI,
            margins: cellMarginsPemateri,
          }),
          createCell({
            text: item.petugas.trim() || "-",
            width: 24,
            alignment: AlignmentType.LEFT,
            fontSize: FONT_SIZE_PEMATERI,
            margins: cellMarginsPemateri,
          }),
          createCell({
            text: item.keterangan.trim() || "-",
            width: 20,
            alignment: AlignmentType.LEFT,
            fontSize: FONT_SIZE_PEMATERI,
            margins: cellMarginsPemateri,
          }),
        ],
      }),
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: tableBorder,
    rows: [header, ...dataRows],
  });
}

function createInfaqTable(formData: BeritaAcaraFormData): Table {
  const totalInfaq =
    (formData.infaqAmplop || 0) +
    (formData.infaqPpg || 0) +
    (formData.infaqPresensi || 0);

  const createInfaqRow = (label: string, nominal: number, bold = false) =>
    new TableRow({
      cantSplit: true,
      children: [
        new TableCell({
          width: { size: 38, type: WidthType.PERCENTAGE },
          borders: noBorder,
          margins: { top: 20, bottom: 20, left: 0, right: 30 },
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              alignment: AlignmentType.LEFT,
              children: [
                new TextRun({
                  text: label,
                  bold,
                  font: FONT_FAMILY,
                  size: FONT_SIZE_BODY,
                }),
              ],
            }),
          ],
        }),
        new TableCell({
          width: { size: 4, type: WidthType.PERCENTAGE },
          borders: noBorder,
          margins: { top: 20, bottom: 20, left: 0, right: 30 },
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: ":",
                  bold,
                  font: FONT_FAMILY,
                  size: FONT_SIZE_BODY,
                }),
              ],
            }),
          ],
        }),
        new TableCell({
          width: { size: 58, type: WidthType.PERCENTAGE },
          borders: underlineBorder,
          margins: { top: 20, bottom: 20, left: 30, right: 30 },
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              alignment: AlignmentType.LEFT,
              children: [
                new TextRun({
                  text: formatRupiahIndonesia(nominal),
                  bold,
                  font: FONT_FAMILY,
                  size: FONT_SIZE_BODY,
                }),
              ],
            }),
          ],
        }),
      ],
    });

  return new Table({
    width: { size: 55, type: WidthType.PERCENTAGE },
    borders: noBorder,
    rows: [
      createInfaqRow("Infaq Amplop", formData.infaqAmplop),
      createInfaqRow("Infaq PPG", formData.infaqPpg),
      createInfaqRow("Infaq Presensi", formData.infaqPresensi),
      createInfaqRow("Jumlah", totalInfaq, true),
    ],
  });
}

function createTandaTanganTable(formData: BeritaAcaraFormData): Table {
  const jabatanKyaiDisplay = formData.jabatanKyai || "KYAI DESA";

  const createEmptyCell = (width: number) =>
    new TableCell({
      width: { size: width, type: WidthType.PERCENTAGE },
      borders: noBorder,
      children: [new Paragraph("")],
    });

  const createSignatureCell = (width: number, text: string, bold = false) =>
    new TableCell({
      width: { size: width, type: WidthType.PERCENTAGE },
      borders: noBorder,
      children: [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({
              text,
              bold,
              font: FONT_FAMILY,
              size: FONT_SIZE_BODY,
            }),
          ],
        }),
      ],
    });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: noBorder,
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          createEmptyCell(33),
          createSignatureCell(34, "Mengetahui,"),
          createEmptyCell(33),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          createSignatureCell(33, "Petugas,"),
          createEmptyCell(34),
          createSignatureCell(33, jabatanKyaiDisplay, true),
        ],
      }),
      new TableRow({
        cantSplit: true,
        height: { value: 1200, rule: HeightRule.ATLEAST },
        children: [
          createEmptyCell(33),
          createEmptyCell(34),
          createEmptyCell(33),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          createSignatureCell(33, formData.petugas.trim() || "", true),
          createEmptyCell(34),
          createSignatureCell(33, formData.kyaiDesa.trim() || "", true),
        ],
      }),
    ],
  });
}

export function formatTanggalBeritaAcara(tanggalRaw: string): string {
  if (!tanggalRaw) return "-";

  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(tanggalRaw.trim());

  if (!match) return tanggalRaw;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const dateObj = new Date(year, month - 1, day);
  const hari = NAMA_HARI[dateObj.getDay()] ?? "";

  const pad = (n: number) => String(n).padStart(2, "0");

  return `${hari}, ${pad(day)}/${pad(month)}/${year}`;
}

export function formatRentangTanggalBeritaAcara(
  tanggalMulai: string,
  tanggalSelesai: string,
): string {
  if (!tanggalMulai && !tanggalSelesai) return "-";

  const mulaiFormatted = formatTanggalBeritaAcara(tanggalMulai);

  if (!tanggalSelesai || tanggalMulai === tanggalSelesai) {
    return mulaiFormatted;
  }

  const selesaiFormatted = formatTanggalBeritaAcara(tanggalSelesai);

  return `${mulaiFormatted} sampai ${selesaiFormatted}`;
}

export function formatRupiahIndonesia(nominal: number): string {
  const safeNumber = Number.isFinite(nominal) && nominal >= 0 ? nominal : 0;

  return `Rp${safeNumber.toLocaleString("id-ID")}`;
}

export function sanitizeFileName(name: string): string {
  return name.replace(/[/\\?%*:|"<>]/g, "_").replace(/\s+/g, "_");
}

export async function generateBeritaAcaraDocx(
  kegiatan: BeritaAcaraKegiatan,
  rekap: RekapitulasiBeritaAcara,
  formData: BeritaAcaraFormData,
): Promise<Blob> {
  const titleParagraph = new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 180 },
    children: [
      new TextRun({
        text: "BERITA ACARA",
        bold: true,
        font: FONT_FAMILY,
        size: FONT_SIZE_TITLE,
      }),
    ],
  });

  const tanggalText = formatRentangTanggalBeritaAcara(
    kegiatan.tanggal_mulai,
    kegiatan.tanggal_selesai,
  );

  const identitasTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: noBorder,
    rows: [
      createInfoRow("Acara", kegiatan.nama || "-"),
      createInfoRow("Hari/Tanggal", tanggalText),
      createInfoRow("Tempat", kegiatan.lokasi || "-"),
      createInfoRow("Pembawa Acara", formData.pembawaAcara || "-"),
    ],
  });

  const rekapTable = createRekapTable(rekap);
  const pemateriTable = createPemateriTable(formData.pemateriList);
  const infaqTable = createInfaqTable(formData);
  const tandaTanganTable = createTandaTanganTable(formData);

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              orientation: PageOrientation.PORTRAIT,
            },
            margin: {
              top: 1134,
              bottom: 1134,
              left: 1134,
              right: 1134,
            },
          },
        },
        children: [
          titleParagraph,
          identitasTable,
          new Paragraph({ spacing: { before: 120 } }),
          rekapTable,
          new Paragraph({
            keepNext: true,
            spacing: { before: 160, after: 60 },
            children: [
              new TextRun({
                text: "PEMATERI",
                bold: true,
                font: FONT_FAMILY,
                size: FONT_SIZE_HEADING,
              }),
            ],
          }),
          pemateriTable,
          new Paragraph({ spacing: { before: 120 } }),
          infaqTable,
          new Paragraph({ spacing: { before: 160 } }),
          tandaTanganTable,
        ],
      },
    ],
  });

  return await Packer.toBlob(doc);
}

export async function downloadBeritaAcaraDocxFile(
  kegiatan: BeritaAcaraKegiatan,
  rekap: RekapitulasiBeritaAcara,
  formData: BeritaAcaraFormData,
): Promise<void> {
  const blob = await generateBeritaAcaraDocx(kegiatan, rekap, formData);

  const safeKegiatan = sanitizeFileName(kegiatan.nama || "Kegiatan");

  const safeTanggal = (kegiatan.tanggal_mulai || "Tanggal").slice(0, 10);

  const fileName = `Berita_Acara_${safeKegiatan}_${safeTanggal}.docx`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = fileName;

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
