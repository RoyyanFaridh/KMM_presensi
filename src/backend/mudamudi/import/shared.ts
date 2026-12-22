import ExcelJS from "exceljs";

export type ImportMode = "Umum" | "Pondok";

export type ImportField =
  | "desa"
  | "kelompok"
  | "nama"
  | "asal_peserta"
  | "jenis_kelamin"
  | "tempat_lahir"
  | "tahun_lahir"
  | "no_hp"
  | "pekerjaan"
  | "jenjang"
  | "kelas"
  | "alamat";

export type ImportRow = {
  desa: string;
  kelompok: string;
  nama: string;
  asal_peserta: string;
  jenis_kelamin: string;
  tempat_lahir: string | null;
  tahun_lahir: number | null;
  no_hp: string | null;
  pekerjaan: string | null;
  jenjang: string;
  kelas: string;
  alamat: string | null;
  presentFields: ImportField[];
};

export type ImportError = {
  rowNumber: number;
  message: string;
};

export type ImportWarning = {
  rowNumber: number;
  message: string;
};

export type ImportParseResult = {
  data: ImportRow[];
  errors: ImportError[];
  warnings: ImportWarning[];
};

export type RawImportData = {
  headers: string[];
  rows: string[][];
};

export type HeaderMap = Map<string, number>;

export const CURRENT_YEAR = new Date().getFullYear();

export function normalizeHeader(value: unknown): string {
  return String(value ?? "")
    .replace(/^\uFEFF/, "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, " ");
}

export function normalizeText(value: string): string {
  return value.trim().toLocaleLowerCase("id-ID").replace(/\s+/g, " ");
}

export function normalizePhone(value: string): string {
  return value.replace(/[\s-]/g, "");
}

export function emptyToNull(value: string): string | null {
  return value.trim() || null;
}

export function findOption(value: string, options: readonly string[]): string {
  const normalized = normalizeText(value);

  return options.find((option) => normalizeText(option) === normalized) ?? "";
}

export function parseYear(value: string): number | null {
  const normalized = value.trim();

  if (!/^\d{4}$/.test(normalized)) {
    return null;
  }

  const year = Number(normalized);

  if (year < 1900 || year > CURRENT_YEAR) {
    return null;
  }

  return year;
}

export function isValidPhone(value: string): boolean {
  return /^(\+62|62|0)\d{8,15}$/.test(normalizePhone(value));
}

export function buildHeaderMap(headers: string[]): HeaderMap {
  const headerMap: HeaderMap = new Map();

  headers.forEach((value, index) => {
    const header = normalizeHeader(value);

    if (!header) return;

    if (headerMap.has(header)) {
      throw new Error(`Header "${header}" ditemukan lebih dari satu kali.`);
    }

    headerMap.set(header, index);
  });

  return headerMap;
}

export function validateHeaders(
  headerMap: HeaderMap,
  requiredHeaders: readonly string[],
  mode: ImportMode,
): void {
  const missingHeaders = requiredHeaders.filter(
    (header) => !headerMap.has(header),
  );

  if (missingHeaders.length > 0) {
    throw new Error(
      [
        `Format file Import ${mode} tidak sesuai.`,
        `Kolom yang tidak ditemukan: ${missingHeaders.join(", ")}.`,
        `Silakan gunakan template Export ${mode}.`,
      ].join(" "),
    );
  }
}

export function getValue(
  row: string[],
  headerMap: HeaderMap,
  header: string,
): string {
  const columnIndex = headerMap.get(header);

  if (columnIndex === undefined) {
    return "";
  }

  return String(row[columnIndex] ?? "").trim();
}

export function getPresentFields(
  headerMap: HeaderMap,
  headerToField: Record<string, ImportField>,
): ImportField[] {
  return Object.entries(headerToField)
    .filter(([header]) => headerMap.has(header))
    .map(([, field]) => field);
}

function getCellValue(cell: ExcelJS.Cell): string {
  const value = cell.value;

  if (value === null || value === undefined) {
    return "";
  }

  if (value instanceof Date) {
    return String(value.getFullYear());
  }

  if (typeof value === "object") {
    if ("result" in value) {
      const result = value.result;

      if (result === null || result === undefined) {
        return "";
      }

      if (result instanceof Date) {
        return String(result.getFullYear());
      }

      return String(result).trim();
    }

    if ("richText" in value && Array.isArray(value.richText)) {
      return value.richText
        .map((item) => String(item.text ?? ""))
        .join("")
        .trim();
    }

    if ("text" in value) {
      return String(value.text ?? "").trim();
    }

    if ("hyperlink" in value) {
      const hyperlinkValue = value as {
        text?: string;
        hyperlink?: string;
      };

      return String(
        hyperlinkValue.text ?? hyperlinkValue.hyperlink ?? "",
      ).trim();
    }

    return "";
  }

  return String(value).trim();
}

async function parseXlsx(file: File): Promise<RawImportData> {
  const buffer = await file.arrayBuffer();
  const workbook = new ExcelJS.Workbook();

  await workbook.xlsx.load(buffer);

  const worksheet = workbook.worksheets[0];

  if (!worksheet) {
    throw new Error("Worksheet Excel tidak ditemukan.");
  }

  const headerRow = worksheet.getRow(1);
  const headers: string[] = [];

  for (
    let column = 1;
    column <= Math.max(headerRow.cellCount, worksheet.columnCount);
    column++
  ) {
    headers[column - 1] = normalizeHeader(
      getCellValue(headerRow.getCell(column)),
    );
  }

  const rows: string[][] = [];

  for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
    const excelRow = worksheet.getRow(rowNumber);
    const values: string[] = [];

    for (let column = 1; column <= headers.length; column++) {
      values[column - 1] = getCellValue(excelRow.getCell(column));
    }

    rows.push(values);
  }

  return { headers, rows };
}

function detectDelimiter(content: string): "," | ";" {
  const firstLine = content.split(/\r\n|\n|\r/).find((line) => line.trim());

  if (!firstLine) return ",";

  let commaCount = 0;
  let semicolonCount = 0;
  let insideQuotes = false;

  for (let index = 0; index < firstLine.length; index++) {
    const char = firstLine[index];

    if (char === '"') {
      if (insideQuotes && firstLine[index + 1] === '"') {
        index++;
      } else {
        insideQuotes = !insideQuotes;
      }

      continue;
    }

    if (!insideQuotes) {
      if (char === ",") commaCount++;
      if (char === ";") semicolonCount++;
    }
  }

  return semicolonCount > commaCount ? ";" : ",";
}

function parseCsvContent(content: string): string[][] {
  const normalized = content
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n");

  if (!normalized.trim()) {
    return [];
  }

  const delimiter = detectDelimiter(normalized);

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentValue = "";
  let insideQuotes = false;

  for (let index = 0; index < normalized.length; index++) {
    const char = normalized[index];

    if (char === '"') {
      if (insideQuotes && normalized[index + 1] === '"') {
        currentValue += '"';
        index++;
      } else {
        insideQuotes = !insideQuotes;
      }

      continue;
    }

    if (char === delimiter && !insideQuotes) {
      currentRow.push(currentValue.trim());
      currentValue = "";
      continue;
    }

    if (char === "\n" && !insideQuotes) {
      currentRow.push(currentValue.trim());

      if (currentRow.some((value) => value.trim() !== "")) {
        rows.push(currentRow);
      }

      currentRow = [];
      currentValue = "";
      continue;
    }

    currentValue += char;
  }

  currentRow.push(currentValue.trim());

  if (currentRow.some((value) => value.trim() !== "")) {
    rows.push(currentRow);
  }

  if (insideQuotes) {
    throw new Error(
      "Format CSV tidak valid. Terdapat tanda kutip yang tidak berpasangan.",
    );
  }

  return rows;
}

async function parseCsv(file: File): Promise<RawImportData> {
  const content = await file.text();
  const rows = parseCsvContent(content);

  if (rows.length === 0) {
    throw new Error("File CSV kosong.");
  }

  return {
    headers: rows[0].map(normalizeHeader),
    rows: rows.slice(1),
  };
}

export async function readImportFile(file: File): Promise<RawImportData> {
  const fileName = file.name.toLowerCase();

  if (fileName.endsWith(".xlsx")) {
    return parseXlsx(file);
  }

  if (fileName.endsWith(".csv")) {
    return parseCsv(file);
  }

  throw new Error("Format file tidak didukung. Gunakan file .xlsx atau .csv.");
}

export function createEmptyImportRow(values: Partial<ImportRow>): ImportRow {
  return {
    desa: "",
    kelompok: "",
    nama: "",
    asal_peserta: "Umum",
    jenis_kelamin: "",
    tempat_lahir: null,
    tahun_lahir: null,
    no_hp: null,
    pekerjaan: null,
    jenjang: "",
    kelas: "",
    alamat: null,
    presentFields: [],
    ...values,
  };
}
