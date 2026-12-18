import { formatRentangTanggal } from "../../../../backend/kegiatan/format";
import { CARD_CLASS } from "../constants";
import type { Kegiatan } from "../types";

export function KegiatanInfoCard({ kegiatan }: { kegiatan: Kegiatan }) {
  return (
    <section className={CARD_CLASS}>
      <div className="border-b border-gray-100 px-3.5 py-3 sm:px-4">
        <p className="text-ui-sm font-medium uppercase tracking-wide text-gray-400">
          Informasi Kegiatan
        </p>
        <h2 className="mt-1 wrap-break-word text-ui-lg font-semibold leading-5 text-gray-900">
          {kegiatan.nama || "Belum ada nama kegiatan"}
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-3 p-3.5 sm:p-4">
        {/* Jadwal kegiatan */}
        <div className="min-w-0">
          <p className="mb-2 text-ui-base font-semibold text-gray-700">
            Jadwal Kegiatan
          </p>

          <div className="space-y-2">
            <div>
              <p className="text-ui-sm text-gray-500">Tanggal kegiatan</p>
              <p className="mt-0.5 wrap-break-word text-ui-base font-medium leading-4 text-gray-800">
                {formatRentangTanggal(kegiatan.tanggal_mulai, kegiatan.tanggal_mulai)}{" "}
                <span className="mx-0.5 text-gray-400">→</span>
                {formatRentangTanggal(kegiatan.tanggal_selesai, kegiatan.tanggal_selesai)}
              </p>
            </div>

            <div>
              <p className="text-ui-sm text-gray-500">Waktu</p>
              <p className="mt-0.5 text-ui-base font-medium leading-4 text-gray-800">
                {kegiatan.jam_mulai?.slice(0, 5) || "-"}–
                {kegiatan.jam_selesai?.slice(0, 5) || "-"}
              </p>
            </div>
          </div>
        </div>

        {/* Lokasi dan sasaran */}
        <div className="min-w-0 space-y-3 border-l border-gray-100 pl-3">
          <div>
            <p className="mb-1 text-ui-base font-semibold text-gray-700">Lokasi</p>
            <p className="wrap-break-word text-ui-base font-medium leading-4 text-gray-800">
              {kegiatan.lokasi?.trim() || "Belum diisi"}
            </p>
          </div>

          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
              <p className="text-ui-base font-semibold text-gray-700">
                Sasaran Peserta
              </p>
              <span className="text-ui-sm text-gray-500">
                {Array.isArray(kegiatan.desa)
                  ? `${kegiatan.desa.length} desa`
                  : "0 desa"}
              </span>
            </div>

            <div className="mb-2">
              <p className="mb-1 text-ui-sm text-gray-500">Asal peserta</p>
              <div className="flex flex-wrap gap-1">
                {(kegiatan.asal_peserta?.length ? kegiatan.asal_peserta : ["Semua asal peserta"]).map((asal) => (
                  <span key={asal} className="max-w-full wrap-break-word rounded-md bg-emerald-50 px-2 py-1 text-ui-sm font-medium text-emerald-700">
                    {asal}
                  </span>
                ))}
              </div>
            </div>

            {Array.isArray(kegiatan.desa) && kegiatan.desa.length > 0 ? (
              <div className="flex flex-wrap gap-1">
                {kegiatan.desa.map((desa) => (
                  <span
                    key={desa}
                    className="max-w-full wrap-break-word rounded-md bg-gray-100 px-2 py-1 text-ui-sm font-medium text-gray-700"
                  >
                    {desa}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-ui-sm leading-4 text-gray-500">
                Tidak ada sasaran desa yang ditentukan.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
