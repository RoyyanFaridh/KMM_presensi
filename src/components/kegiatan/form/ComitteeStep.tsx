"use client";

import { useMemo, useState } from "react";
import type { Dispatch, SetStateAction } from "react";

import type { PanitiaInput } from "../../../backend/kegiatan/types";

import { SectionHeading } from "./FormComponents";

export type PanitiaOption = {
  id: number;
  nama: string;
  desa: string | null;
  kelompok: string | null;
  kelas: string | null;
  asal_peserta: "Umum" | "Pondok";
};

type CommitteeStepProps = {
  hidden: boolean;
  loading: boolean;
  anggota: PanitiaOption[];
  panitia: PanitiaInput[];
  onChange: (panitia: PanitiaInput[]) => void;
  selectedIds: number[];
  onSelectedIdsChange: Dispatch<SetStateAction<number[]>>;
  error?: string;
};

export default function CommitteeStep({
  hidden,
  loading,
  anggota,
  panitia,
  onChange,
  selectedIds,
  onSelectedIdsChange,
  error,
}: CommitteeStepProps) {
  const [search, setSearch] = useState("");

  // ID anggota yang sudah masuk daftar panitia.
  const assignedIds = useMemo(
    () => new Set(panitia.map((item) => item.mudamudi_id)),
    [panitia],
  );

  // Peta anggota berdasarkan ID.
  const anggotaMap = useMemo(
    () => new Map(anggota.map((item) => [item.id, item])),
    [anggota],
  );

  // Pilihan sementara yang masih tersedia untuk ditambahkan.
  const validSelectedIds = useMemo(
    () =>
      selectedIds.filter((id) => anggotaMap.has(id) && !assignedIds.has(id)),
    [selectedIds, anggotaMap, assignedIds],
  );

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  // Filter anggota berdasarkan pencarian.
  const filteredAnggota = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return anggota
      .filter((item) => !assignedIds.has(item.id))
      .filter((item) => {
        if (!keyword) return true;

        return (
          item.nama.toLowerCase().includes(keyword) ||
          (item.desa ?? "").toLowerCase().includes(keyword) ||
          (item.kelompok ?? "").toLowerCase().includes(keyword) ||
          (item.kelas ?? "").toLowerCase().includes(keyword) ||
          item.asal_peserta.toLowerCase().includes(keyword)
        );
      })
      .sort((a, b) => a.nama.localeCompare(b.nama, "id"));
  }, [anggota, search, assignedIds]);

  const allFilteredSelected =
    filteredAnggota.length > 0 &&
    filteredAnggota.every((item) => selectedSet.has(item.id));

  // Centang atau batalkan satu anggota.
  function toggleSelection(id: number) {
    if (loading || assignedIds.has(id)) return;

    onSelectedIdsChange((current) => {
      if (current.includes(id)) {
        return current.filter((item) => item !== id);
      }

      return [...current, id];
    });
  }

  // Centang atau batalkan semua hasil pencarian.
  function toggleAllFiltered() {
    if (loading || filteredAnggota.length === 0) return;

    const filteredIds = filteredAnggota.map((item) => item.id);

    onSelectedIdsChange((current) => {
      const currentSet = new Set(current);

      const allSelected = filteredIds.every((id) => currentSet.has(id));

      if (allSelected) {
        return current.filter((id) => !filteredIds.includes(id));
      }

      return [...new Set([...current, ...filteredIds])];
    });
  }

  // Masukkan seluruh anggota yang dicentang ke daftar panitia.
  function addSelectedPanitia() {
    if (loading || validSelectedIds.length === 0) return;

    const anggotaBaru: PanitiaInput[] = validSelectedIds.map((id) => ({
      mudamudi_id: id,
      sie: "",
    }));

    onChange([...panitia, ...anggotaBaru]);

    // Pilihan sementara dikosongkan setelah berhasil ditambahkan.
    onSelectedIdsChange([]);
  }

  // Hapus anggota dari daftar panitia.
  function removePanitia(id: number) {
    if (loading) return;

    onChange(panitia.filter((item) => item.mudamudi_id !== id));

    onSelectedIdsChange((current) =>
      current.filter((selectedId) => selectedId !== id),
    );
  }

  // Perbarui Sie anggota panitia.
  function updateSie(id: number, sie: string) {
    if (loading) return;

    onChange(
      panitia.map((item) =>
        item.mudamudi_id === id ? { ...item, sie } : item,
      ),
    );
  }

  const totalUmum = panitia.filter(
    (item) => anggotaMap.get(item.mudamudi_id)?.asal_peserta === "Umum",
  ).length;

  const totalPondok = panitia.filter(
    (item) => anggotaMap.get(item.mudamudi_id)?.asal_peserta === "Pondok",
  ).length;

  return (
    <section
      hidden={hidden}
      className="space-y-5"
      aria-label="Kepanitiaan kegiatan"
    >
      <SectionHeading
        title="Kepanitiaan"
        description="Pilih beberapa anggota sekaligus, kemudian tambahkan ke daftar panitia. Sie dapat dilengkapi setelah anggota ditambahkan."
      />

      <fieldset disabled={loading} className="space-y-4">
        {/* Pemilihan anggota */}
        <div className="space-y-3 rounded-xl border border-border-green p-3">
          <div>
            <label
              htmlFor="panitia-search"
              className="text-ui-sm font-semibold text-primary-text"
            >
              Cari Muda-Mudi
            </label>

            <input
              id="panitia-search"
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama, desa, kelompok, kelas..."
              className="mt-2 w-full rounded-lg border border-border-green bg-white px-3 py-2.5 text-ui-sm text-primary-text outline-none transition placeholder:text-secondary-text focus:border-primary-green"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-ui-xs text-secondary-text">
              {filteredAnggota.length} anggota tersedia
            </p>

            <button
              type="button"
              onClick={toggleAllFiltered}
              disabled={filteredAnggota.length === 0 || loading}
              className="text-ui-xs font-semibold text-primary-green transition hover:text-hover-green disabled:opacity-50"
            >
              {allFilteredSelected ? "Batal pilih hasil" : "Pilih semua hasil"}
            </button>
          </div>

          <div className="max-h-72 space-y-1 overflow-y-auto rounded-lg border border-border-green p-2">
            {filteredAnggota.length === 0 ? (
              <p className="px-2 py-6 text-center text-ui-xs text-secondary-text">
                {anggota.length === 0
                  ? "Belum ada anggota yang tersedia."
                  : "Tidak ada anggota yang sesuai dengan pencarian."}
              </p>
            ) : (
              filteredAnggota.map((item) => {
                const checked = selectedSet.has(item.id);

                return (
                  <label
                    key={item.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-lg px-2.5 py-2.5 transition ${
                      checked ? "bg-light-green" : "hover:bg-main-bg"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSelection(item.id)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-primary-green"
                    />

                    <span className="min-w-0 flex-1">
                      <span className="block wrap-break-word text-ui-sm font-medium text-primary-text">
                        {item.nama}
                      </span>

                      <span className="mt-0.5 block text-ui-xs text-secondary-text">
                        {item.desa ?? "Pondok"}
                        {item.kelompok ? ` · ${item.kelompok}` : ""}
                        {item.kelas ? ` · ${item.kelas}` : ""}
                        {" · "}
                        {item.asal_peserta}
                      </span>
                    </span>
                  </label>
                );
              })
            )}
          </div>

          {/* Ringkasan pilihan sementara */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-green pt-3">
            <div>
              <p className="text-ui-sm font-semibold text-primary-text">
                {validSelectedIds.length} anggota dipilih
              </p>

              <p className="mt-0.5 text-ui-xs text-secondary-text">
                Pilihan tetap tersimpan saat kamu mengganti pencarian.
              </p>
            </div>

            <button
              type="button"
              onClick={addSelectedPanitia}
              disabled={validSelectedIds.length === 0 || loading}
              className="rounded-lg bg-primary-green px-4 py-2.5 text-ui-sm font-semibold text-white transition hover:bg-hover-green disabled:cursor-not-allowed disabled:opacity-50"
            >
              Tambahkan Panitia
              {validSelectedIds.length > 0 && ` (${validSelectedIds.length})`}
            </button>
          </div>
        </div>

        {/* Daftar panitia terpilih */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-ui-sm font-semibold text-primary-text">
              Daftar Panitia
            </h3>

            <span className="rounded-full bg-light-green px-2.5 py-1 text-ui-xs font-semibold text-primary-green">
              {panitia.length} orang
            </span>
          </div>

          {panitia.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <span className="rounded-lg bg-light-green px-2.5 py-1.5 text-ui-xs font-medium text-primary-green">
                Umum: {totalUmum}
              </span>

              <span className="rounded-lg bg-main-bg px-2.5 py-1.5 text-ui-xs font-medium text-secondary-text">
                Pondok: {totalPondok}
              </span>
            </div>
          )}

          {panitia.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border-green px-4 py-8 text-center">
              <p className="text-ui-sm font-medium text-primary-text">
                Belum ada panitia
              </p>

              <p className="mt-1 text-ui-xs text-secondary-text">
                Pilih anggota di atas, kemudian klik Tambahkan Panitia.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {panitia.map((item, index) => {
                const anggotaItem = anggotaMap.get(item.mudamudi_id);

                return (
                  <div
                    key={item.mudamudi_id}
                    className="rounded-xl border border-border-green bg-white p-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-light-green text-ui-xs font-semibold text-primary-green">
                          {index + 1}
                        </span>

                        <div className="min-w-0">
                          <p className="wrap-break-word text-ui-sm font-semibold text-primary-text">
                            {anggotaItem?.nama ??
                              `Muda-Mudi #${item.mudamudi_id}`}
                          </p>

                          {anggotaItem && (
                            <p className="mt-0.5 text-ui-xs text-secondary-text">
                              {anggotaItem.desa ?? "Pondok"}
                              {anggotaItem.kelompok
                                ? ` · ${anggotaItem.kelompok}`
                                : ""}
                              {" · "}
                              {anggotaItem.asal_peserta}
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => removePanitia(item.mudamudi_id)}
                        disabled={loading}
                        aria-label={`Hapus ${anggotaItem?.nama ?? "panitia"}`}
                        className="shrink-0 rounded-lg px-2 py-1 text-ui-xs font-semibold text-status-danger transition hover:bg-status-danger-bg disabled:opacity-50"
                      >
                        Hapus
                      </button>
                    </div>

                    <div className="mt-3">
                      <label
                        htmlFor={`panitia-sie-${item.mudamudi_id}`}
                        className="text-ui-xs font-semibold text-primary-text"
                      >
                        Sie
                        <span className="ml-1 font-normal text-secondary-text">
                          (Opsional)
                        </span>
                      </label>

                      <input
                        id={`panitia-sie-${item.mudamudi_id}`}
                        type="text"
                        value={item.sie}
                        onChange={(event) =>
                          updateSie(item.mudamudi_id, event.target.value)
                        }
                        placeholder="Contoh: Acara, Konsumsi, Perlengkapan"
                        maxLength={100}
                        className="mt-1.5 w-full rounded-lg border border-border-green bg-white px-3 py-2 text-ui-sm text-primary-text outline-none transition placeholder:text-secondary-text focus:border-primary-green"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {error && (
          <p role="alert" className="text-ui-xs text-status-danger">
            {error}
          </p>
        )}
      </fieldset>
    </section>
  );
}
