"use client";

import type { Dispatch, SetStateAction } from "react";

import type { FieldErrors } from "../../../backend/kegiatan/types";

import {
  ASAL_PESERTA_OPTIONS,
  DESA_OPTIONS,
  JENIS_KELAMIN_OPTIONS,
  UMUM_KELAS_OPTIONS,
  PONDOK_KELAS_OPTIONS,
} from "../../../backend/mudamudi/constants";

import {
  ChoiceLabel,
  ModeOption,
  SectionAction,
  SectionHeading,
  type GroupMode,
} from "./FormComponents";

type KelasOption =
  | (typeof UMUM_KELAS_OPTIONS)[number]
  | (typeof PONDOK_KELAS_OPTIONS)[number];

type TargetStepProps = {
  hidden: boolean;
  loading: boolean;

  isSuperAdmin: boolean;
  desaAdmin: string | null;

  selectedAsalPeserta: string[];
  toggleAsalPeserta: (value: string) => void;

  selectedDesa: string[];
  toggleDesa: (value: string) => void;

  selectedKelompok: string[];
  effectiveKelompok: string[];
  availableKelompok: string[];
  allKelompokSelected: boolean;

  groupMode: GroupMode;
  changeGroupMode: (value: GroupMode) => void;
  toggleKelompok: (value: string) => void;
  toggleAllKelompok: () => void;

  availableKelas: readonly KelasOption[];
  selectedKelasEffective: readonly KelasOption[];
  selectedKelas: string[];
  allKelasSelected: boolean;
  kelasLabel: string;
  toggleKelas: (value: KelasOption) => void;
  toggleAllKelas: () => void;

  isUmumSelected: boolean;
  isPondokSelected: boolean;
  isPondokOnly: boolean;

  availableJenjang: string[];
  effectiveJenjang: string[];
  allJenjangSelected: boolean;

  jenjangMode: GroupMode;
  jenjangLabel: string;
  changeJenjangMode: (value: GroupMode) => void;
  toggleJenjang: (value: string) => void;
  toggleAllJenjang: () => void;
  toggleAllJenjangForKelas: (kelas: string) => void;

  jenisKelamin: string;
  setJenisKelamin: Dispatch<SetStateAction<string>>;

  fieldErrors: FieldErrors;
  jenjangFieldError: string | undefined;
  setStepError: Dispatch<SetStateAction<string>>;
};

const labelClassName = "text-ui-sm font-semibold text-primary-text";

const errorClassName = "mt-1 text-ui-xs text-status-danger";

function ErrorText({ children }: { children?: string }) {
  if (!children) return null;

  return <p className={errorClassName}>{children}</p>;
}

export default function TargetStep({
  hidden,
  loading,

  isSuperAdmin,
  desaAdmin,

  selectedAsalPeserta,
  toggleAsalPeserta,

  selectedDesa,
  toggleDesa,

  effectiveKelompok,
  availableKelompok,

  groupMode,
  changeGroupMode,
  toggleKelompok,
  toggleAllKelompok,

  availableKelas,
  selectedKelasEffective,
  kelasLabel,
  toggleKelas,
  toggleAllKelas,

  isUmumSelected,
  isPondokSelected,
  isPondokOnly,

  availableJenjang,
  effectiveJenjang,

  jenjangMode,
  jenjangLabel,
  changeJenjangMode,
  toggleJenjang,
  toggleAllJenjang,

  jenisKelamin,
  setJenisKelamin,

  fieldErrors,
  jenjangFieldError,
}: TargetStepProps) {
  const handleAsalPesertaToggle = (value: string) => {
    if (!isSuperAdmin || loading) return;

    toggleAsalPeserta(value);
  };

  const handleJenisKelaminChange = (value: string) => {
    if (loading) return;

    setJenisKelamin((current) => (current === value ? "" : value));
  };

  const handleSelectAllJenisKelamin = () => {
    if (loading) return;

    setJenisKelamin("");
  };

  const handleToggleAllKelompok = () => {
    if (loading) return;

    toggleAllKelompok();
  };

  const handleToggleAllKelas = () => {
    if (loading) return;

    toggleAllKelas();
  };

  const handleToggleAllJenjang = () => {
    if (loading) return;

    toggleAllJenjang();
  };

  // Hilangkan duplikasi kelas berdasarkan nama.
  // Kelas Umum dan Pondok yang namanya sama cukup ditampilkan satu kali.
  const uniqueKelas = Array.from(new Set(availableKelas));

  // Jenjang hanya berasal dari peserta Umum.
  // Hilangkan duplikasi jenjang yang muncul dari beberapa kelas.
  const uniqueJenjang = isUmumSelected
    ? Array.from(new Set(availableJenjang))
    : [];

  return (
    <section
      hidden={hidden}
      className="space-y-6"
      aria-label="Target peserta kegiatan"
    >
      <fieldset disabled={loading} className="space-y-6">
        {/* Asal peserta */}
        <section className="space-y-3">
          <SectionHeading
            title="Asal Peserta"
            description="Tentukan asal peserta yang menjadi target kegiatan."
          />

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ASAL_PESERTA_OPTIONS.map((origin) => (
              <ChoiceLabel
                key={origin}
                label={origin}
                checked={selectedAsalPeserta.includes(origin)}
                disabled={!isSuperAdmin || loading}
                onChange={() => handleAsalPesertaToggle(origin)}
              />
            ))}
          </div>

          {!isSuperAdmin && (
            <p className="text-ui-xs text-secondary-text">
              Admin Desa hanya dapat membuat kegiatan untuk peserta Umum.
              {desaAdmin && (
                <>
                  {" "}
                  Wilayah administrasi: <strong>{desaAdmin}</strong>.
                </>
              )}
            </p>
          )}

          <ErrorText>{fieldErrors.asal_peserta}</ErrorText>
        </section>

        {/* Target desa */}
        {isUmumSelected && (
          <section className="space-y-3 border-t border-border-green pt-4">
            <SectionHeading
              title="Target Desa"
              description="Pilih desa yang menjadi sasaran peserta Umum."
            />

            <div className="flex flex-wrap gap-2">
              {DESA_OPTIONS.map((desa) => (
                <ChoiceLabel
                  key={desa}
                  label={desa}
                  checked={selectedDesa.includes(desa)}
                  disabled={loading}
                  onChange={() => toggleDesa(desa)}
                />
              ))}
            </div>

            <ErrorText>{fieldErrors.desa}</ErrorText>
          </section>
        )}

        {/* Target kelompok */}
        {isUmumSelected && selectedDesa.length > 0 && (
          <section className="space-y-3 border-t border-border-green pt-4">
            <SectionHeading
              title="Target Kelompok"
              description="Tentukan apakah kegiatan berlaku untuk semua kelompok atau kelompok tertentu."
            />

            <div className="flex gap-2">
              <ModeOption
                checked={groupMode === "all"}
                title="Semua Kelompok"
                description="Semua kelompok di desa terpilih."
                onClick={() => changeGroupMode("all")}
              />

              <ModeOption
                checked={groupMode === "specific"}
                title="Pilih Kelompok"
                description="Pilih kelompok tertentu."
                onClick={() => changeGroupMode("specific")}
              />
            </div>

            {groupMode === "specific" && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className={labelClassName}>Daftar Kelompok</p>

                  <div className="flex gap-3">
                    <SectionAction onClick={handleToggleAllKelompok}>
                      Pilih Semua
                    </SectionAction>

                    <SectionAction onClick={handleToggleAllKelompok}>
                      Hapus Semua
                    </SectionAction>
                  </div>
                </div>

                {availableKelompok.length > 0 ? (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {availableKelompok.map((kelompok) => (
                      <ChoiceLabel
                        key={kelompok}
                        label={kelompok}
                        checked={effectiveKelompok.includes(kelompok)}
                        disabled={loading}
                        onChange={() => toggleKelompok(kelompok)}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="text-ui-sm text-secondary-text">
                    Tidak ada kelompok untuk desa yang dipilih.
                  </p>
                )}

                <ErrorText>{fieldErrors.kelompok}</ErrorText>
              </>
            )}
          </section>
        )}

        {/* Target kelas */}
        {(isUmumSelected || isPondokSelected) && (
          <section className="space-y-3 border-t border-border-green pt-4">
            <SectionHeading
              title="Target Kelas"
              description="Pilih kelas peserta yang menjadi target kegiatan."
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className={labelClassName}>Daftar Kelas</p>
                <p className="text-ui-xs text-secondary-text">{kelasLabel}</p>
              </div>

              <div className="flex gap-3">
                <SectionAction onClick={handleToggleAllKelas}>
                  Pilih Semua
                </SectionAction>

                <SectionAction onClick={handleToggleAllKelas}>
                  Hapus Semua
                </SectionAction>
              </div>
            </div>

            {uniqueKelas.length > 0 ? (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {uniqueKelas.map((kelas) => (
                  <ChoiceLabel
                    key={`kelas-${kelas}`}
                    label={kelas}
                    checked={selectedKelasEffective.includes(kelas)}
                    disabled={loading}
                    onChange={() => toggleKelas(kelas)}
                  />
                ))}
              </div>
            ) : (
              <p className="text-ui-sm text-secondary-text">
                Tidak ada kelas yang tersedia.
              </p>
            )}

            <ErrorText>{fieldErrors.kelas}</ErrorText>

            {isPondokOnly && (
              <p className="text-ui-xs text-secondary-text">
                Target kelas Pondok menggunakan pilihan kelas khusus Pondok.
              </p>
            )}
          </section>
        )}

        {/* Target jenjang: khusus Umum */}
        {isUmumSelected && uniqueJenjang.length > 0 && (
          <section className="space-y-3 border-t border-border-green pt-4">
            <SectionHeading
              title="Target Jenjang"
              description="Filter jenjang hanya diterapkan pada peserta Umum. Peserta Pondok tidak dibatasi oleh filter jenjang."
            />

            <p className="text-ui-xs text-secondary-text">{jenjangLabel}</p>

            <div className="flex gap-2">
              <ModeOption
                checked={jenjangMode === "all"}
                title="Semua Jenjang"
                description="Semua jenjang pada kelas terpilih."
                onClick={() => changeJenjangMode("all")}
              />

              <ModeOption
                checked={jenjangMode === "specific"}
                title="Pilih Jenjang"
                description="Pilih jenjang tertentu."
                onClick={() => changeJenjangMode("specific")}
              />
            </div>

            {jenjangMode === "specific" && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className={labelClassName}>Daftar Jenjang</p>

                  <div className="flex gap-3">
                    <SectionAction onClick={handleToggleAllJenjang}>
                      Pilih Semua
                    </SectionAction>

                    <SectionAction onClick={handleToggleAllJenjang}>
                      Hapus Semua
                    </SectionAction>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {uniqueJenjang.map((jenjang) => (
                    <ChoiceLabel
                      key={`jenjang-${jenjang}`}
                      label={jenjang}
                      checked={effectiveJenjang.includes(jenjang)}
                      disabled={loading}
                      onChange={() => toggleJenjang(jenjang)}
                    />
                  ))}
                </div>

                <ErrorText>
                  {jenjangFieldError || fieldErrors.jenjang}
                </ErrorText>
              </>
            )}

            {jenjangMode === "all" && (
              <p className="text-ui-xs text-secondary-text">
                Semua jenjang yang tersedia pada kelas terpilih akan menjadi
                target kegiatan.
              </p>
            )}
          </section>
        )}

        {/* Jenis kelamin */}
        <section className="space-y-3 border-t border-border-green pt-4">
          <SectionHeading
            title="Jenis Kelamin"
            description="Opsional. Kosongkan jika kegiatan ditujukan untuk semua jenis kelamin."
          />

          <div className="flex flex-wrap gap-2">
            <ChoiceLabel
              label="Semua"
              checked={!jenisKelamin}
              disabled={loading}
              onChange={handleSelectAllJenisKelamin}
            />

            {JENIS_KELAMIN_OPTIONS.map((item) => (
              <ChoiceLabel
                key={item}
                label={item}
                checked={jenisKelamin === item}
                disabled={loading}
                onChange={() => handleJenisKelaminChange(item)}
              />
            ))}
          </div>

          <ErrorText>{fieldErrors.jenis_kelamin}</ErrorText>
        </section>

        {/* Informasi target campuran */}
        {isUmumSelected && isPondokSelected && (
          <div className="rounded-lg border border-border-green bg-light-green p-3">
            <p className="text-ui-sm leading-5 text-primary-text">
              <strong>Perhatian:</strong> Filter desa, kelompok, dan jenjang
              hanya berlaku untuk peserta Umum. Peserta Pondok tidak dibatasi
              oleh filter wilayah maupun jenjang.
            </p>
          </div>
        )}
      </fieldset>
    </section>
  );
}
