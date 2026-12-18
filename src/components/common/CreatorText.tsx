import type { Kegiatan } from "../../backend/kegiatan/types";

export interface CreatorTextProps {
  kegiatan: Kegiatan;
  className?: string;
}

export function CreatorText({ kegiatan, className = "" }: CreatorTextProps) {
  const creator = kegiatan.creator_label || kegiatan.creator_nama || "Admin";

  return <span className={className}>Dibuat oleh {creator}</span>;
}

export default CreatorText;
