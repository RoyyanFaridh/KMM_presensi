"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

import type {
  Mudamudi,
  FieldErrors,
  AsalPeserta,
} from "../../backend/mudamudi/types";

import {
  DESA_OPTIONS,
  KELOMPOK_BY_DESA,
  JENIS_KELAMIN_OPTIONS,
  JENJANG_OPTIONS,
  ASAL_PESERTA_OPTIONS,
  PONDOK_KELAS_OPTIONS,
  calculateKelasFromJenjang,
} from "../../backend/mudamudi/constants";

import {
  ModalWrapper,
  Button,
  IconButton,
  CloseIcon,
  PlusIcon,
  EditIcon,
  AlertCircleIcon,
} from "../common";

type Props = {
  mode: "add" | "edit";
  initialData?: Mudamudi;
  defaultAsalPeserta?: AsalPeserta;
  adminDesa: string | null;
  fieldErrors: FieldErrors;
  error: string;
  isSubmitting: boolean;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void | Promise<void>;
  onClose: () => void;
};

const inputClass =
  "h-9 w-full min-w-0 rounded-xl border border-border-green bg-white px-3 text-ui-base text-primary-text outline-none transition placeholder:text-secondary-text focus:border-primary-green focus:ring-2 focus:ring-accent-green/20 disabled:cursor-not-allowed disabled:bg-main-bg";

const selectClass =
  "h-9 w-full min-w-0 rounded-xl border border-border-green bg-white px-3 text-ui-base text-primary-text outline-none transition focus:border-primary-green focus:ring-2 focus:ring-accent-green/20 disabled:cursor-not-allowed disabled:bg-main-bg";

const labelClass =
  "mb-1.5 block text-ui-sm font-semibold leading-4 text-primary-text";

const helperClass = "mt-1 text-ui-sm leading-4 text-secondary-text";

function FieldError({ children }: { children?: string }) {
  if (!children) return null;

  return (
    <p className="mt-1 text-ui-sm leading-4 text-status-danger">{children}</p>
  );
}

function RequiredMark() {
  return <span className="text-status-danger">*</span>;
}

export default function MudamudiFormModal({
  mode,
  initialData,
  defaultAsalPeserta = "Umum",
  adminDesa,
  fieldErrors,
  error,
  isSubmitting,
  onSubmit,
  onClose,
}: Props) {
  const isAdminDesa = adminDesa !== null;
  const isAdd = mode === "add";

  const currentYear = new Date().getFullYear();

  const initialAsalPeserta = initialData?.asal_peserta ?? defaultAsalPeserta;

  const [asalPeserta, setAsalPeserta] =
    useState<AsalPeserta>(initialAsalPeserta);

  const [desa, setDesa] = useState(adminDesa ?? initialData?.desa ?? "");

  const [kelompok, setKelompok] = useState(initialData?.kelompok ?? "");

  const [jenjang, setJenjang] = useState(initialData?.jenjang ?? "");

  const [kelasPondok, setKelasPondok] = useState(
    initialData?.asal_peserta === "Pondok" ? initialData.kelas : "",
  );

  const isPondok = asalPeserta === "Pondok";

  // Admin desa hanya dapat mengelola peserta Umum.
  const asalPesertaOptions = ASAL_PESERTA_OPTIONS.filter(
    (option) => !isAdminDesa || option === "Umum",
  );

  // Sinkronisasi desa ketika data awal atau wilayah admin berubah.
  useEffect(() => {
    if (adminDesa !== null) {
      setDesa(adminDesa);
    } else {
      setDesa(initialData?.desa ?? "");
    }
  }, [adminDesa, initialData?.desa]);

  // Sinkronisasi field ketika data edit atau default asal peserta berubah.
  useEffect(() => {
    setAsalPeserta(initialData?.asal_peserta ?? defaultAsalPeserta);

    setKelompok(initialData?.kelompok ?? "");
    setJenjang(initialData?.jenjang ?? "");

    setKelasPondok(
      initialData?.asal_peserta === "Pondok" ? initialData.kelas : "",
    );
  }, [
    initialData?.id,
    initialData?.asal_peserta,
    initialData?.kelompok,
    initialData?.jenjang,
    initialData?.kelas,
    defaultAsalPeserta,
  ]);

  const kelompokOptions = useMemo(
    () =>
      desa
        ? (KELOMPOK_BY_DESA[desa as keyof typeof KELOMPOK_BY_DESA] ?? [])
        : [],
    [desa],
  );

  // Pastikan kelompok sesuai dengan desa yang dipilih.
  useEffect(() => {
    if (
      kelompok &&
      !kelompokOptions.some((option) => String(option) === kelompok)
    ) {
      setKelompok("");
    }
  }, [kelompok, kelompokOptions]);

  const kelasOtomatis = calculateKelasFromJenjang(jenjang);

  const handleAsalPesertaChange = (value: AsalPeserta) => {
    setAsalPeserta(value);

    if (value === "Pondok") {
      // Pondok tidak menggunakan desa, kelompok, dan jenjang.
      setDesa("");
      setKelompok("");
      setJenjang("");

      setKelasPondok(
        initialData?.asal_peserta === "Pondok" ? initialData.kelas : "",
      );

      return;
    }

    // Umum menggunakan desa, kelompok, dan jenjang.
    setDesa(adminDesa ?? "");
    setKelompok("");
    setJenjang("");
    setKelasPondok("");
  };

  const handleClose = () => {
    if (!isSubmitting) {
      onClose();
    }
  };

  return (
    <ModalWrapper
      onClose={handleClose}
      ariaLabel={isAdd ? "Tambah data Generus" : "Ubah data Generus"}
      size="lg"
    >
      <form
        key={`${mode}-${initialData?.id ?? "new"}`}
        onSubmit={onSubmit}
        aria-busy={isSubmitting}
        className="w-full"
      >
        <fieldset
          disabled={isSubmitting}
          className="m-0 flex max-h-[90dvh] min-h-0 w-full min-w-0 flex-col overflow-hidden border-0 bg-white p-0"
        >
          {/* Header */}
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border-green px-4 py-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  isAdd
                    ? "bg-light-green text-primary-green"
                    : "bg-status-info-bg text-status-info"
                }`}
              >
                {isAdd ? (
                  <PlusIcon className="h-4 w-4" />
                ) : (
                  <EditIcon className="h-4 w-4" />
                )}
              </div>

              <div className="min-w-0">
                <h2 className="text-ui-lg font-semibold leading-5 text-primary-text">
                  {isAdd ? "Tambah Data Generus" : "Edit Data Generus"}
                </h2>

                <p className="mt-0.5 text-ui-sm leading-4 text-secondary-text">
                  {isAdd
                    ? "Tambahkan Generus baru ke database GENARA"
                    : "Perbarui informasi data Generus"}
                </p>
              </div>
            </div>

            <IconButton
              type="button"
              label="Tutup"
              variant="ghost"
              size="sm"
              onClick={handleClose}
              disabled={isSubmitting}
            >
              <CloseIcon className="h-4 w-4" />
            </IconButton>
          </header>

          {/* Form content */}
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3.5 sm:space-y-4 sm:px-5 sm:py-4">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-status-danger/20 bg-status-danger-bg px-3 py-2.5"
              >
                <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-status-danger" />

                <p className="text-ui-base leading-4 text-status-danger">
                  {error}
                </p>
              </div>
            )}

            {/* Nama */}
            <div>
              <label htmlFor="nama" className={labelClass}>
                Nama Lengkap <RequiredMark />
              </label>

              <input
                id="nama"
                name="nama"
                type="text"
                required
                placeholder="Masukkan nama lengkap"
                defaultValue={initialData?.nama ?? ""}
                aria-invalid={!!fieldErrors.nama}
                className={`${inputClass} ${
                  fieldErrors.nama
                    ? "border-status-danger focus:border-status-danger focus:ring-status-danger/10"
                    : ""
                }`}
              />

              <FieldError>{fieldErrors.nama}</FieldError>
            </div>

            {/* Asal Peserta */}
            <div>
              <label htmlFor="asal_peserta" className={labelClass}>
                Asal Peserta <RequiredMark />
              </label>

              <select
                id="asal_peserta"
                name="asal_peserta"
                value={asalPeserta}
                required
                onChange={(e) =>
                  handleAsalPesertaChange(e.target.value as AsalPeserta)
                }
                aria-invalid={!!fieldErrors.asal_peserta}
                className={`${selectClass} ${
                  fieldErrors.asal_peserta ? "border-status-danger" : ""
                }`}
              >
                {asalPesertaOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>

              <FieldError>{fieldErrors.asal_peserta}</FieldError>

              {isAdminDesa && (
                <p className={helperClass}>
                  Admin desa hanya dapat mengelola peserta Umum.
                </p>
              )}
            </div>

            {/* Field khusus Umum */}
            {!isPondok ? (
              <div className="grid grid-cols-2 gap-3">
                {/* Desa */}
                <div className="min-w-0">
                  <label htmlFor="desa" className={labelClass}>
                    Desa <RequiredMark />
                  </label>

                  {isAdminDesa ? (
                    <>
                      <div className="flex h-9 w-full min-w-0 items-center truncate rounded-xl border border-border-green bg-main-bg px-3 text-ui-base text-secondary-text">
                        {adminDesa}
                      </div>

                      <input type="hidden" name="desa" value={desa} />
                    </>
                  ) : (
                    <select
                      id="desa"
                      name="desa"
                      value={desa}
                      required
                      onChange={(e) => {
                        setDesa(e.target.value);
                        setKelompok("");
                      }}
                      aria-invalid={!!fieldErrors.desa}
                      className={`${selectClass} ${
                        fieldErrors.desa ? "border-status-danger" : ""
                      }`}
                    >
                      <option value="">Pilih desa</option>

                      {DESA_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  )}

                  <FieldError>{fieldErrors.desa}</FieldError>

                  {isAdminDesa && (
                    <p className={helperClass}>Mengikuti wilayah admin desa.</p>
                  )}
                </div>

                {/* Kelompok */}
                <div className="min-w-0">
                  <label htmlFor="kelompok" className={labelClass}>
                    Kelompok <RequiredMark />
                  </label>

                  <select
                    id="kelompok"
                    name="kelompok"
                    value={kelompok}
                    required
                    onChange={(e) => setKelompok(e.target.value)}
                    disabled={!desa}
                    aria-invalid={!!fieldErrors.kelompok}
                    className={`${selectClass} ${
                      fieldErrors.kelompok ? "border-status-danger" : ""
                    }`}
                  >
                    <option value="">
                      {desa ? "Pilih kelompok" : "Pilih desa dahulu"}
                    </option>

                    {kelompokOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>

                  <FieldError>{fieldErrors.kelompok}</FieldError>
                </div>
              </div>
            ) : (
              <>
                {/* Pondok tidak memiliki desa dan kelompok */}
                <input type="hidden" name="desa" value="" />
                <input type="hidden" name="kelompok" value="" />

                <div className="rounded-xl border border-border-green bg-main-bg px-3 py-2.5">
                  <p className="text-ui-sm font-semibold text-primary-text">
                    Data Pondok
                  </p>

                  <p className="mt-1 text-ui-sm leading-4 text-secondary-text">
                    Peserta Pondok tidak terikat pada desa maupun kelompok.
                  </p>
                </div>
              </>
            )}

            {/* Jenis Kelamin */}
            <div>
              <label htmlFor="jenis_kelamin" className={labelClass}>
                Jenis Kelamin <RequiredMark />
              </label>

              <select
                id="jenis_kelamin"
                name="jenis_kelamin"
                required
                defaultValue={initialData?.jenis_kelamin ?? ""}
                aria-invalid={!!fieldErrors.jenis_kelamin}
                className={`${selectClass} ${
                  fieldErrors.jenis_kelamin ? "border-status-danger" : ""
                }`}
              >
                <option value="">Pilih jenis kelamin</option>

                {JENIS_KELAMIN_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>

              <FieldError>{fieldErrors.jenis_kelamin}</FieldError>
            </div>

            {/* Tempat dan Tahun Lahir */}
            <div className="grid grid-cols-2 gap-3">
              <div className="min-w-0">
                <label htmlFor="tempat_lahir" className={labelClass}>
                  Tempat Lahir
                </label>

                <input
                  id="tempat_lahir"
                  name="tempat_lahir"
                  type="text"
                  placeholder="Tempat lahir"
                  defaultValue={initialData?.tempat_lahir ?? ""}
                  aria-invalid={!!fieldErrors.tempat_lahir}
                  className={`${inputClass} ${
                    fieldErrors.tempat_lahir ? "border-status-danger" : ""
                  }`}
                />

                <FieldError>{fieldErrors.tempat_lahir}</FieldError>
              </div>

              <div className="min-w-0">
                <label htmlFor="tahun_lahir" className={labelClass}>
                  Tahun Lahir{" "}
                  <span className="font-normal text-secondary-text">
                    (Opsional)
                  </span>
                </label>

                <input
                  id="tahun_lahir"
                  name="tahun_lahir"
                  type="number"
                  min="1900"
                  max={currentYear}
                  step="1"
                  placeholder={String(currentYear - 20)}
                  defaultValue={
                    initialData?.tahun_lahir != null
                      ? String(initialData.tahun_lahir)
                      : ""
                  }
                  aria-invalid={!!fieldErrors.tahun_lahir}
                  className={`${inputClass} ${
                    fieldErrors.tahun_lahir ? "border-status-danger" : ""
                  }`}
                />

                <FieldError>{fieldErrors.tahun_lahir}</FieldError>
              </div>
            </div>

            {/* Jenjang dan Kelas Umum */}
            {!isPondok ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="min-w-0">
                    <label htmlFor="jenjang" className={labelClass}>
                      Jenjang <RequiredMark />
                    </label>

                    <select
                      id="jenjang"
                      name="jenjang"
                      value={jenjang}
                      required
                      onChange={(e) => setJenjang(e.target.value)}
                      aria-invalid={!!fieldErrors.jenjang}
                      className={`${selectClass} ${
                        fieldErrors.jenjang ? "border-status-danger" : ""
                      }`}
                    >
                      <option value="">Pilih jenjang</option>

                      {JENJANG_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>

                    <FieldError>{fieldErrors.jenjang}</FieldError>
                  </div>

                  <div className="min-w-0">
                    <label htmlFor="kelas_preview" className={labelClass}>
                      Kelas
                    </label>

                    <input
                      id="kelas_preview"
                      type="text"
                      value={kelasOtomatis}
                      readOnly
                      placeholder="Otomatis"
                      className={`${inputClass} cursor-not-allowed bg-main-bg text-secondary-text`}
                    />

                    <input type="hidden" name="kelas" value={kelasOtomatis} />

                    <FieldError>{fieldErrors.kelas}</FieldError>
                  </div>
                </div>

                <p className={helperClass}>
                  Kelas ditentukan otomatis berdasarkan jenjang yang dipilih.
                </p>
              </>
            ) : (
              <>
                {/* Pondok menggunakan kelas manual */}
                <input type="hidden" name="jenjang" value="" />

                <div>
                  <label htmlFor="kelas" className={labelClass}>
                    Kelas Pondok <RequiredMark />
                  </label>

                  <select
                    id="kelas"
                    name="kelas"
                    value={kelasPondok}
                    required
                    onChange={(e) => setKelasPondok(e.target.value)}
                    aria-invalid={!!fieldErrors.kelas}
                    className={`${selectClass} ${
                      fieldErrors.kelas ? "border-status-danger" : ""
                    }`}
                  >
                    <option value="">Pilih kelas Pondok</option>

                    {PONDOK_KELAS_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>

                  <FieldError>{fieldErrors.kelas}</FieldError>

                  <p className={helperClass}>
                    Pilih kelas sesuai kategori peserta Pondok.
                  </p>
                </div>
              </>
            )}

            {/* Pekerjaan */}
            <div>
              <label htmlFor="pekerjaan" className={labelClass}>
                Pekerjaan
              </label>

              <input
                id="pekerjaan"
                name="pekerjaan"
                type="text"
                placeholder="Masukkan pekerjaan"
                defaultValue={initialData?.pekerjaan ?? ""}
                aria-invalid={!!fieldErrors.pekerjaan}
                className={`${inputClass} ${
                  fieldErrors.pekerjaan ? "border-status-danger" : ""
                }`}
              />

              <FieldError>{fieldErrors.pekerjaan}</FieldError>
            </div>

            {/* Nomor HP */}
            <div>
              <label htmlFor="no_hp" className={labelClass}>
                No. HP
              </label>

              <input
                id="no_hp"
                name="no_hp"
                type="tel"
                inputMode="numeric"
                placeholder="Masukkan nomor HP"
                defaultValue={initialData?.no_hp ?? ""}
                aria-invalid={!!fieldErrors.no_hp}
                className={`${inputClass} ${
                  fieldErrors.no_hp ? "border-status-danger" : ""
                }`}
              />

              <FieldError>{fieldErrors.no_hp}</FieldError>
            </div>

            {/* Alamat */}
            <div>
              <label htmlFor="alamat" className={labelClass}>
                Alamat
              </label>

              <textarea
                id="alamat"
                name="alamat"
                rows={2}
                placeholder="Masukkan alamat"
                defaultValue={initialData?.alamat ?? ""}
                aria-invalid={!!fieldErrors.alamat}
                className={`w-full min-w-0 resize-none rounded-xl border border-border-green bg-white px-3 py-2 text-ui-base text-primary-text outline-none transition placeholder:text-secondary-text focus:border-primary-green focus:ring-2 focus:ring-accent-green/20 disabled:cursor-not-allowed disabled:bg-main-bg ${
                  fieldErrors.alamat ? "border-status-danger" : ""
                }`}
              />

              <FieldError>{fieldErrors.alamat}</FieldError>
            </div>
          </div>

          {/* Footer */}
          <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-border-green bg-main-bg px-4 py-3 sm:px-5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleClose}
              disabled={isSubmitting}
            >
              Batal
            </Button>

            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={isSubmitting}
              disabled={isSubmitting}
              className="px-4"
            >
              {isSubmitting
                ? "Menyimpan..."
                : isAdd
                  ? "Simpan Data"
                  : "Simpan Perubahan"}
            </Button>
          </footer>
        </fieldset>
      </form>
    </ModalWrapper>
  );
}
