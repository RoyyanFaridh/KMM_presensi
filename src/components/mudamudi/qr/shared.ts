export const MUDA_MUDI_QR_CARD_PREFIX = "SIKEMA:MUDA_MUDI:";

export function getQRNameFontSize(name: string): number {
  return Math.max(8, Math.min(11, 145 / (name.length * 0.58)));
}

export function getQRGenderStyle(gender: string | null | undefined): string {
  switch (gender?.trim().toLowerCase()) {
    case "laki-laki":
      return "bg-blue-50 text-blue-700 border-blue-100";

    case "perempuan":
      return "bg-pink-50 text-pink-700 border-pink-100";

    default:
      return "bg-gray-50 text-gray-600 border-gray-100";
  }
}
