import {
  AlignmentType,
  BorderStyle,
  Document,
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

import type { RekapitulasiBeritaAcara, RekapTotal } from "./beritaAcaraData";

export type BeritaAcaraKegiatan = {
  nama: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  lokasi: string;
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
const FONT_SIZE_TABLE_HEADER = 19;
const FONT_SIZE_TABLE_DATA = 19;

const tableBorder = {
  top: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
  left: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
  right: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
  insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
  insideVertical: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
};

const cellMarginsRekap = {
  top: 60,
  bottom: 60,
  left: 60,
  right: 60,
};

type CellOptions = {
  text: string;
  width?: number;
  alignment?: (typeof AlignmentType)[keyof typeof AlignmentType];
  bold?: boolean;
  fontSize?: number;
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
    borders: tableBorder,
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

type JenisRekapRow = "desa" | "kelompok" | "mt" | "pondok" | "panitia";

function createRekapDataRow(
  nomor: string,
  nama: string,
  data: RekapData,
  jenis: JenisRekapRow,
): TableRow {
  const isDesa = jenis === "desa";
  const isMT = jenis === "mt";
  const isPondok = jenis === "pondok";
  const isPanitia = jenis === "panitia";

  const isMainRow = isDesa || isMT || isPondok || isPanitia;

  let shading: string | undefined;

  if (isDesa) shading = "E8EEF7";
  if (isMT) shading = "FFF2CC";
  if (isPondok) shading = "E2EFDA";
  if (isPanitia) shading = "FCE4D6";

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
          (jenis === "kelompok" || jenis === "pondok" || jenis === "panitia") &&
          index === 1
            ? `   ${value}`
            : value,
        width: widths[index],
        alignment: index === 1 ? AlignmentType.LEFT : AlignmentType.CENTER,
        bold: isMainRow,
        fontSize: FONT_SIZE_TABLE_DATA,
        shading,
      }),
    ),
  });
}

function createRekapSectionRow(title: string, shading = "DCE6F1"): TableRow {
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
        shading,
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

function createRekapTotalRow(label: string, total: RekapTotal): TableRow {
  return new TableRow({
    cantSplit: true,
    children: [
      createCell({
        text: label,
        width: 24,
        columnSpan: 2,
        alignment: AlignmentType.LEFT,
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

function createRekapTableHeaderRows(namaKolom: string): TableRow[] {
  const headerRow1 = new TableRow({
    cantSplit: true,
    tableHeader: true,
    children: [
      createRekapHeaderCell("No.", 5, { rowSpan: 2 }),
      createRekapHeaderCell(namaKolom, 19, {
        rowSpan: 2,
      }),
      createRekapHeaderCell("Kehadiran", 24, {
        columnSpan: 3,
      }),
      createRekapHeaderCell("Izin", 16, {
        columnSpan: 2,
      }),
      createRekapHeaderCell("Wajib Hadir", 16, {
        columnSpan: 2,
      }),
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

  return [headerRow1, headerRow2];
}

function createRekapTable(namaKolom: string, rows: TableRow[]): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: tableBorder,
    rows: [...createRekapTableHeaderRows(namaKolom), ...rows],
  });
}

function createRekapTableUmum(
  rekap: RekapitulasiBeritaAcara,
  includeTotal: boolean,
): Table | null {
  const totalUmum = rekap.perDesa.reduce(
    (total, desa) => total + desa.totalWajib,
    0,
  );

  if (totalUmum <= 0) {
    return null;
  }

  const rows: TableRow[] = [createRekapSectionRow("UMUM")];

  let nomor = 1;

  rekap.perDesa.forEach((desa) => {
    rows.push(createRekapDataRow(String(nomor++), desa.desa, desa, "desa"));

    desa.perKelompok.forEach((kelompok) => {
      rows.push(
        createRekapDataRow("", kelompok.kelompok, kelompok, "kelompok"),
      );
    });
  });

  if (includeTotal) {
    rows.push(createRekapTotalRow("TOTAL PESERTA", rekap.total));
  }

  return createRekapTable("Desa / Kelompok", rows);
}

function createRekapTablePondok(
  rekap: RekapitulasiBeritaAcara,
  includeTotal: boolean,
): Table | null {
  const pondokAktif = rekap.perPondok.filter((kelas) => kelas.totalWajib > 0);

  if (pondokAktif.length === 0) {
    return null;
  }

  const rows: TableRow[] = [createRekapSectionRow("PONDOK", "E2EFDA")];

  pondokAktif.forEach((kelas, index) => {
    rows.push(
      createRekapDataRow(String(index + 1), kelas.kelompok, kelas, "pondok"),
    );
  });

  if (includeTotal) {
    rows.push(createRekapTotalRow("TOTAL PESERTA", rekap.total));
  }

  return createRekapTable("Kelas Pondok", rows);
}

function createRekapTableMT(
  rekap: RekapitulasiBeritaAcara,
  includeTotal: boolean,
): Table | null {
  if (rekap.perMT.totalWajib <= 0) {
    return null;
  }

  const rows: TableRow[] = [
    createRekapSectionRow("MT", "FFF2CC"),
    createRekapDataRow("1", "MT", rekap.perMT, "mt"),
  ];

  if (includeTotal) {
    rows.push(createRekapTotalRow("TOTAL PESERTA", rekap.total));
  }

  return createRekapTable("Kelas", rows);
}

function createRekapTablePanitia(rekap: RekapitulasiBeritaAcara): Table | null {
  const panitiaAktif = rekap.perPanitia.filter((sie) => sie.totalWajib > 0);

  if (panitiaAktif.length === 0) {
    return null;
  }

  const rows: TableRow[] = [createRekapSectionRow("PANITIA", "FCE4D6")];

  panitiaAktif.forEach((sie, index) => {
    rows.push(
      createRekapDataRow(String(index + 1), sie.kelompok, sie, "panitia"),
    );
  });

  rows.push(createRekapTotalRow("TOTAL PANITIA", rekap.totalPanitia));

  return createRekapTable("Sie Panitia", rows);
}

function createRekapTables(rekap: RekapitulasiBeritaAcara): Table[] {
  // Tentukan kategori peserta yang benar-benar memiliki data.
  const adaUmum = rekap.perDesa.some((desa) => desa.totalWajib > 0);

  const adaPondok = rekap.perPondok.some((kelas) => kelas.totalWajib > 0);

  const adaMT = rekap.perMT.totalWajib > 0;

  // Kategori peserta terakhir akan menampung total peserta.
  const kategoriPesertaTerakhir = adaMT
    ? "mt"
    : adaPondok
      ? "pondok"
      : adaUmum
        ? "umum"
        : null;

  const tableUmum = createRekapTableUmum(
    rekap,
    kategoriPesertaTerakhir === "umum",
  );

  const tablePondok = createRekapTablePondok(
    rekap,
    kategoriPesertaTerakhir === "pondok",
  );

  const tableMT = createRekapTableMT(rekap, kategoriPesertaTerakhir === "mt");

  const tablePanitia = createRekapTablePanitia(rekap);

  const tables = [tableUmum, tablePondok, tableMT, tablePanitia].filter(
    (table): table is Table => table !== null,
  );

  if (tables.length > 0) {
    return tables;
  }

  return [
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: tableBorder,
      rows: [
        ...createRekapTableHeaderRows("Kategori"),
        createRekapSectionRow("BELUM ADA DATA REKAP"),
      ],
    }),
  ];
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

export function sanitizeFileName(name: string): string {
  return name.replace(/[/\\?%*:|"<>]/g, "_").replace(/\s+/g, "_");
}

async function generateDocx(
  kegiatan: BeritaAcaraKegiatan,
  rekap: RekapitulasiBeritaAcara,
  orientation: (typeof PageOrientation)[keyof typeof PageOrientation],
): Promise<Blob> {
  const titleParagraph = new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 100 },
    children: [
      new TextRun({
        text: "BERITA ACARA",
        bold: true,
        font: FONT_FAMILY,
        size: FONT_SIZE_TITLE,
      }),
    ],
  });

  const kegiatanParagraph = new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 240 },
    children: [
      new TextRun({
        text: kegiatan.nama || "-",
        bold: true,
        font: FONT_FAMILY,
        size: FONT_SIZE_HEADING,
      }),
    ],
  });

  const rekapTables = createRekapTables(rekap);

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { orientation },
            margin:
              orientation === PageOrientation.LANDSCAPE
                ? {
                    top: 850,
                    bottom: 850,
                    left: 850,
                    right: 850,
                  }
                : {
                    top: 1134,
                    bottom: 1134,
                    left: 1134,
                    right: 1134,
                  },
          },
        },
        children: [
          titleParagraph,
          kegiatanParagraph,
          ...rekapTables.flatMap((table, index) =>
            index === 0
              ? [table]
              : [
                  new Paragraph({
                    spacing: { before: 180 },
                  }),
                  table,
                ],
          ),
        ],
      },
    ],
  });

  return await Packer.toBlob(doc);
}

export async function generateBeritaAcaraDocx(
  kegiatan: BeritaAcaraKegiatan,
  rekap: RekapitulasiBeritaAcara,
): Promise<Blob> {
  return generateDocx(kegiatan, rekap, PageOrientation.PORTRAIT);
}

export async function generateRekapBeritaAcaraDocx(
  kegiatan: BeritaAcaraKegiatan,
  rekap: RekapitulasiBeritaAcara,
): Promise<Blob> {
  return generateDocx(kegiatan, rekap, PageOrientation.LANDSCAPE);
}

export async function downloadBeritaAcaraDocxFile(
  kegiatan: BeritaAcaraKegiatan,
  rekap: RekapitulasiBeritaAcara,
): Promise<void> {
  const blob = await generateRekapBeritaAcaraDocx(kegiatan, rekap);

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
