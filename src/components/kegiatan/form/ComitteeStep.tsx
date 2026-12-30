"use client";

import { useMemo, useState } from "react";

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
  error?: string;
};

export default function CommitteeStep({
  hidden,
  loading,
  anggota,
  panitia,
  onChange,
  error,
}: CommitteeStepProps) {
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const assignedIds = useMemo(
    () => new Set(panitia.map((item) => item.mudamudi_id)),
    [panitia],
  );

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

  const selectedAnggota = useMemo(
    () => new Map(anggota.map((item) => [item.id, item])),
    [anggota],
  );

  const availableIds = useMemo(
    () => new Set(filteredAnggota.map((item) => item.id)),
    [filteredAnggota],
  );

  const validSelectedIds = useMemo(
    () => selectedIds.filter((id) => availableIds.has(id)),
    [selectedIds, availableIds],
  );

  const allFilteredSelected =
    filteredAnggota.length > 0 &&
    filteredAnggota.every((item) => validSelectedIds.includes(item.id));

  function toggleSelected(id: number) {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }

  function toggleAllFiltered() {
    const filteredIds = filteredAnggota.map((item) => item.id);

    setSelectedIds((current) => {
      const validCurrent = current.filter((id) => !assignedIds.has(id));

      if (allFilteredSelected) {
        return validCurrent.filter((id) => !filteredIds.includes(id));
      }

      return [...new Set([...validCurrent, ...filteredIds])];
    });
  }

  function addSelectedPanitia() {
    const newPanitia = validSelectedIds
      .filter((id) => !assignedIds.has(id))
      .map((id) => ({
        mudamudi_id: id,
        sie: "",
      }));

    if (newPanitia.length === 0) return;

    onChange([...panitia, ...newPanitia]);
    setSelectedIds([]);
  }

  function updateSie(id: number, sie: string) {
    onChange(
      panitia.map((item) =>
        item.mudamudi_id === id ? { ...item, sie } : item,
      ),
    );
  }

  function removePanitia(id: number) {
    onChange(panitia.filter((item) => item.mudamudi_id !== id));

    setSelectedIds((current) => current.filter((item) => item !== id));
  }

  return (
    <section
      hidden={hidden}
      className="space-y-5"
      aria-label="Kepanitiaan kegiatan"
    >
      <SectionHeading
        title="Kepanitiaan"
        description="Cari dan pilih beberapa Muda-Mudi sekaligus untuk menjadi panitia kegiatan. Sie dapat dilengkapi sekarang atau nanti."
      />

      <fieldset disabled={loading} className="space-y-4">
        {/* Pencarian dan pemilihan anggota */}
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
              {filteredAnggota.length} anggota ditemukan
            </p>

            <button
              type="button"
              onClick={toggleAllFiltered}
              disabled={filteredAnggota.length === 0 || loading}
              className="text-ui-xs font-semibold text-primary-green transition hover:text-hover-green disabled:opacity-50"
            >
              {allFilteredSelected ? "Batalkan semua" : "Pilih semua hasil"}
            </button>
          </div>

          <div className="max-h-64 space-y-1 overflow-y-auto rounded-lg border border-border-green p-2">
            {filteredAnggota.length === 0 ? (
              <p className="px-2 py-6 text-center text-ui-xs text-secondary-text">
                Tidak ada anggota yang sesuai dengan pencarian.
              </p>
            ) : (
              filteredAnggota.map((item) => {
                const checked = validSelectedIds.includes(item.id);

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
                      onChange={() => toggleSelected(item.id)}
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

          <div className="flex items-center justify-between gap-3">
            <p className="text-ui-xs text-secondary-text">
              {validSelectedIds.length} anggota dipilih
            </p>

            <button
              type="button"
              onClick={addSelectedPanitia}
              disabled={validSelectedIds.length === 0 || loading}
              className="rounded-lg bg-primary-green px-4 py-2.5 text-ui-sm font-semibold text-white transition hover:bg-hover-green disabled:cursor-not-allowed disabled:opacity-50"
            >
              + Tambahkan{" "}
              {validSelectedIds.length > 0 ? validSelectedIds.length : ""}{" "}
              Panitia
            </button>
          </div>
        </div>

        {/* Daftar panitia terpilih */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-ui-sm font-semibold text-primary-text">
              Daftar Panitia
            </h3>

            <span className="rounded-full bg-light-green px-2.5 py-1 text-ui-xs font-semibold text-primary-green">
              {panitia.length} orang
            </span>
          </div>

          {panitia.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border-green px-4 py-8 text-center">
              <p className="text-ui-sm font-medium text-primary-text">
                Belum ada panitia
              </p>

              <p className="mt-1 text-ui-xs text-secondary-text">
                Pilih anggota dari daftar di atas untuk menambah panitia.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {panitia.map((item, index) => {
                const anggotaItem = selectedAnggota.get(item.mudamudi_id);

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
                        placeholder="Boleh dikosongkan sementara"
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