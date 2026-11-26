import { NextResponse } from "next/server";
import { createAdminClient } from "../../../../src/backend/supabase/admin";
import { freezeKegiatanSnapshotIfNeeded } from "../../../../src/backend/presensi/snapshot";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret) {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const supabase = createAdminClient();

  const { data: unfrozenKegiatan, error } = await supabase
    .from("kegiatan")
    .select(
      "id, tanggal_selesai, jam_selesai, desa, kelompok, kelas, jenjang, jenis_kelamin, target_frozen_at",
    )
    .is("target_frozen_at", null)
    .not("tanggal_selesai", "is", null);

  if (error) {
    console.error("[cron/freeze-snapshots] Gagal mengambil kegiatan:", error);
    return NextResponse.json(
      { error: "Gagal mengambil daftar kegiatan" },
      { status: 500 },
    );
  }

  let frozenCount = 0;

  for (const item of unfrozenKegiatan ?? []) {
    if (!item.tanggal_selesai) continue;

    const didFreeze = await freezeKegiatanSnapshotIfNeeded({
      id: item.id,
      tanggal_selesai: item.tanggal_selesai,
      jam_selesai: item.jam_selesai,
      desa: item.desa,
      kelompok: item.kelompok,
      kelas: item.kelas,
      jenjang: item.jenjang,
      jenis_kelamin: item.jenis_kelamin,
      target_frozen_at: item.target_frozen_at,
    });

    if (didFreeze) {
      frozenCount++;
    }
  }

  return NextResponse.json({
    ok: true,
    checked: (unfrozenKegiatan ?? []).length,
    frozen: frozenCount,
  });
}
