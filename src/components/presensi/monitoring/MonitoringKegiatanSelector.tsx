"use client";

import { useEffect, useRef, useState } from "react";

import {
  Card,
  CardHeader,
  CardBody,
  Badge,
  SearchInput,
  IconButton,
  CalendarIcon,
  ClockIcon,
  LocationIcon,
  ChevronDownIcon,
  CheckIcon,
} from "../../common";

import {
  formatJam,
  formatRentangTanggal,
} from "../../../backend/kegiatan/format";

import type { Kegiatan } from "../../../backend/kegiatan/types";

type Props = {
  kegiatan: Kegiatan[];
  selectedKegiatanId: number | null;
  onSelect: (kegiatanId: number) => void;
};

function KegiatanInfo({ item }: { item: Kegiatan }) {
  const tanggal = formatRentangTanggal(
    item.tanggal_mulai,
    item.tanggal_selesai,
  );

  const waktu = `${formatJam(item.jam_mulai)}–${formatJam(item.jam_selesai)}`;

  const asalPeserta = item.asal_peserta ?? [];
  const desa = item.desa ?? [];
  const kelompok = item.kelompok ?? [];
  const jenjang = item.jenjang ?? [];
  const kelas = item.kelas ?? [];

  const DetailItem = ({
    label,
    values,
  }: {
    label: string;
    values: string[];
  }) => (
    <div className="min-w-0">
      <p className="mb-1 text-ui-xs text-secondary-text">{label}</p>

      <div className="flex flex-wrap gap-1.5">
        {values.length > 0 ? (
          values.map((value) => (
            <Badge key={value} variant="success" size="sm">
              {value}
            </Badge>
          ))
        ) : (
          <span className="text-ui-sm text-secondary-text">Semua</span>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-w-0 space-y-3">
      <h3 className="wrap-break-word text-ui-lg font-semibold leading-5 text-primary-text">
        {item.nama || "Belum ada nama kegiatan"}
      </h3>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex min-w-0 items-start gap-2">
          <CalendarIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary-green" />

          <div className="min-w-0">
            <p className="text-ui-xs text-secondary-text">Tanggal</p>
            <p className="mt-0.5 wrap-break-word text-ui-sm font-medium text-primary-text">
              {tanggal}
            </p>
          </div>
        </div>

        <div className="flex min-w-0 items-start gap-2">
          <ClockIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary-green" />

          <div className="min-w-0">
            <p className="text-ui-xs text-secondary-text">Waktu</p>
            <p className="mt-0.5 text-ui-sm font-medium text-primary-text">
              {waktu}
            </p>
          </div>
        </div>

        <div className="flex min-w-0 items-start gap-2 sm:col-span-2">
          <LocationIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary-green" />

          <div className="min-w-0">
            <p className="text-ui-xs text-secondary-text">Lokasi</p>
            <p className="mt-0.5 wrap-break-word text-ui-sm font-medium text-primary-text">
              {item.lokasi?.trim() || "Belum diisi"}
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-border-green pt-3">
        <p className="mb-2.5 text-ui-xs font-semibold uppercase tracking-wide text-secondary-text">
          Sasaran kegiatan
        </p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <DetailItem label="Desa" values={desa} />
          <DetailItem label="Kelompok" values={kelompok} />
          <DetailItem label="Jenjang" values={jenjang} />
          <DetailItem label="Kelas" values={kelas} />
          <DetailItem label="Asal peserta" values={asalPeserta} />
        </div>
      </div>
    </div>
  );
}

function KegiatanOption({ item }: { item: Kegiatan }) {
  const tanggal = formatRentangTanggal(
    item.tanggal_mulai,
    item.tanggal_selesai,
  );

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <p className="wrap-break-word text-ui-sm font-semibold text-primary-text">
        {item.nama || "Belum ada nama kegiatan"}
      </p>

      <div className="flex min-w-0 items-center gap-1.5">
        <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-secondary-text" />

        <span className="text-ui-xs text-secondary-text">{tanggal}</span>
      </div>
    </div>
  );
}

export default function MonitoringKegiatanSelector({
  kegiatan,
  selectedKegiatanId,
  onSelect,
}: Props) {
  const [open, setOpen] = useState(false);
  const [searchKegiatan, setSearchKegiatan] = useState("");

  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedKegiatan = kegiatan.find(
    (item) => item.id === selectedKegiatanId,
  );

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
        setSearchKegiatan("");
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  function handleSelect(kegiatanId: number) {
    onSelect(kegiatanId);
    setOpen(false);
    setSearchKegiatan("");
  }

  const filteredKegiatan = kegiatan.filter((item) => {
    const keyword = searchKegiatan.trim().toLocaleLowerCase("id");

    if (!keyword) return true;

    return (
      (item.nama || "").toLocaleLowerCase("id").includes(keyword) ||
      (item.lokasi || "").toLocaleLowerCase("id").includes(keyword)
    );
  });

  return (
    <Card
      className={[
        "relative overflow-visible",
        open ? "z-50 ring-1 ring-accent-green/20" : "z-10",
      ].join(" ")}
    >
      <CardHeader>
        <div className="flex min-w-0 items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-ui-lg font-semibold text-primary-text">
              Pilih Kegiatan
            </h2>

            <p className="mt-0.5 text-ui-sm text-secondary-text">
              Pilih kegiatan untuk memantau presensi.
            </p>
          </div>

          {kegiatan.length > 0 && (
            <Badge variant="success" size="sm">
              {kegiatan.length} kegiatan
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardBody className="overflow-visible">
        {kegiatan.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border-green bg-main-bg px-3 py-5 text-center">
            <p className="text-ui-sm font-semibold text-primary-text">
              Belum ada kegiatan
            </p>

            <p className="mt-1 text-ui-sm text-secondary-text">
              Tambahkan kegiatan terlebih dahulu melalui menu Kegiatan.
            </p>
          </div>
        ) : (
          <div ref={dropdownRef} className="relative">
            <label className="mb-1.5 block text-ui-sm font-medium text-primary-text">
              Kegiatan
            </label>

            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              className={[
                "flex w-full items-start justify-between gap-3 rounded-xl border bg-card-bg px-3 py-3 text-left transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-green/30",
                open
                  ? "border-primary-green"
                  : "border-border-green hover:border-accent-green",
              ].join(" ")}
              aria-haspopup="listbox"
              aria-expanded={open}
              aria-label="Pilih kegiatan monitoring"
            >
              {selectedKegiatan ? (
                <div className="min-w-0 flex-1">
                  <KegiatanInfo item={selectedKegiatan} />
                </div>
              ) : (
                <div className="min-w-0 flex-1 py-1">
                  <p className="text-ui-sm text-secondary-text">
                    Pilih kegiatan untuk melihat monitoring presensi.
                  </p>
                </div>
              )}

              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-main-bg text-secondary-text">
                <ChevronDownIcon
                  className={`h-4 w-4 transition-transform duration-200 ${
                    open ? "rotate-180" : ""
                  }`}
                />
              </span>
            </button>

            {open && (
              <div
                className="absolute left-0 right-0 top-full z-100 mt-2 overflow-hidden rounded-2xl border border-border-green bg-card-bg shadow-xl shadow-black/10"
                role="listbox"
                aria-label="Daftar kegiatan"
              >
                {kegiatan.length > 4 && (
                  <div className="border-b border-border-green p-3">
                    <SearchInput
                      inputSize="md"
                      value={searchKegiatan}
                      onChange={(event) =>
                        setSearchKegiatan(event.target.value)
                      }
                      onClear={() => setSearchKegiatan("")}
                      placeholder="Cari nama atau lokasi kegiatan..."
                      aria-label="Cari kegiatan"
                      className="h-9 rounded-xl text-ui-sm"
                    />
                  </div>
                )}

                <div className="max-h-80 space-y-1 overflow-y-auto overscroll-contain p-1.5">
                  {filteredKegiatan.length === 0 ? (
                    <div className="px-3 py-6 text-center">
                      <p className="text-ui-sm font-medium text-primary-text">
                        Kegiatan tidak ditemukan
                      </p>

                      <p className="mt-1 text-ui-xs text-secondary-text">
                        Coba gunakan kata kunci lainnya.
                      </p>
                    </div>
                  ) : (
                    filteredKegiatan.map((item) => {
                      const isSelected = item.id === selectedKegiatanId;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => handleSelect(item.id)}
                          className={[
                            "flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition-colors",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-green/30",
                            isSelected
                              ? "border-accent-green/30 bg-light-green"
                              : "border-transparent hover:bg-main-bg",
                          ].join(" ")}
                        >
                          <div className="min-w-0 flex-1">
                            <KegiatanOption item={item} />
                          </div>

                          {isSelected && (
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-green text-white">
                              <CheckIcon className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-border-green bg-main-bg px-3 py-2">
                  <p className="text-ui-xs text-secondary-text">
                    {filteredKegiatan.length} dari {kegiatan.length} kegiatan
                  </p>

                  <IconButton
                    label="Tutup daftar kegiatan"
                    variant="neutral"
                    size="sm"
                    onClick={() => {
                      setOpen(false);
                      setSearchKegiatan("");
                    }}
                  >
                    <ChevronDownIcon className="h-3.5 w-3.5 rotate-180" />
                  </IconButton>
                </div>
              </div>
            )}
          </div>
        )}
      </CardBody>
    </Card>
  );
}
