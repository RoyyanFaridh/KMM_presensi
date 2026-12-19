"use client";

import { useState } from "react";

import {
  Card,
  CardHeader,
  CardBody,
  Badge,
  CalendarIcon,
  ClockIcon,
  LocationIcon,
  ChevronDownIcon,
} from "../../../../components/common";

import { formatRentangTanggal } from "../../../../backend/kegiatan/format";
import type { Kegiatan } from "../types";

export function KegiatanInfoCard({ kegiatan }: { kegiatan: Kegiatan }) {
  const [isExpanded, setIsExpanded] = useState(false);

  const asalPeserta = kegiatan.asal_peserta?.length
    ? kegiatan.asal_peserta
    : [];

  const desa = Array.isArray(kegiatan.desa) ? kegiatan.desa : [];

  const tanggal = formatRentangTanggal(
    kegiatan.tanggal_mulai,
    kegiatan.tanggal_selesai,
  );

  const waktu = `${kegiatan.jam_mulai?.slice(0, 5) || "-"}–${
    kegiatan.jam_selesai?.slice(0, 5) || "-"
  }`;

  return (
    <Card>
      <CardHeader>
        <div className="relative w-full min-w-0 pr-8">
          <p className="text-ui-xs font-semibold uppercase tracking-wide text-secondary-text">
            Informasi Kegiatan
          </p>

          <h2 className="mt-1 wrap-break-word text-ui-lg font-semibold leading-6 text-primary-text">
            {kegiatan.nama || "Belum ada nama kegiatan"}
          </h2>

          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-expanded={isExpanded}
            aria-controls="kegiatan-info-details"
            aria-label={
              isExpanded
                ? "Sembunyikan informasi kegiatan"
                : "Lihat informasi kegiatan"
            }
            className="absolute right-0 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-secondary-text transition-colors hover:bg-main-bg hover:text-primary-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-green/30 sm:hidden"
          >
            <ChevronDownIcon
              className={`h-3 w-3 transition-transform duration-200 ${
                isExpanded ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>
      </CardHeader>

      <div
        id="kegiatan-info-details"
        className={`${isExpanded ? "block" : "hidden"} sm:block`}
      >
        <CardBody>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6">
            {/* Jadwal kegiatan */}
            <section className="min-w-0">
              <h3 className="mb-3 text-ui-sm font-semibold text-primary-text">
                Jadwal Kegiatan
              </h3>

              <div className="space-y-3">
                <div className="flex items-start gap-2.5">
                  <CalendarIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary-green" />

                  <div className="min-w-0">
                    <p className="text-ui-xs text-secondary-text">Tanggal</p>
                    <p className="mt-0.5 wrap-break-word text-ui-sm font-medium text-primary-text">
                      {tanggal}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <ClockIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary-green" />

                  <div className="min-w-0">
                    <p className="text-ui-xs text-secondary-text">Waktu</p>
                    <p className="mt-0.5 text-ui-sm font-medium text-primary-text">
                      {waktu}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <LocationIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary-green" />

                  <div className="min-w-0">
                    <p className="text-ui-xs text-secondary-text">Lokasi</p>
                    <p className="mt-0.5 wrap-break-word text-ui-sm font-medium text-primary-text">
                      {kegiatan.lokasi?.trim() || "Belum diisi"}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Sasaran peserta */}
            <section className="min-w-0 border-t border-border-green pt-5 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="text-ui-sm font-semibold text-primary-text">
                  Sasaran Peserta
                </h3>

                <span className="shrink-0 text-ui-xs text-secondary-text">
                  {desa.length} desa
                </span>
              </div>

              <div className="space-y-3">
                <div>
                  <p className="mb-1.5 text-ui-xs text-secondary-text">
                    Asal peserta
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {asalPeserta.length > 0 ? (
                      asalPeserta.map((asal) => (
                        <Badge key={asal} variant="success" size="sm">
                          {asal}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-ui-sm text-secondary-text">
                        Semua asal peserta
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <p className="mb-1.5 text-ui-xs text-secondary-text">
                    Desa sasaran
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {desa.length > 0 ? (
                      desa.map((namaDesa) => (
                        <Badge key={namaDesa} variant="neutral" size="sm">
                          {namaDesa}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-ui-sm text-secondary-text">
                        Tidak ada sasaran desa yang ditentukan.
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </section>
          </div>
        </CardBody>
      </div>
    </Card>
  );
}

export default KegiatanInfoCard;
