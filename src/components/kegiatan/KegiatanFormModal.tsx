"use client";

import { useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";

import type { Kegiatan, FieldErrors } from "../../backend/kegiatan/types";

import {
  DESA_OPTIONS,
  UMUM_KELAS_OPTIONS,
  PONDOK_KELAS_OPTIONS,
  ASAL_PESERTA_OPTIONS,
  JENJANG_BY_KELAS,
} from "../../backend/mudamudi/constants";

import { ModalWrapper } from "../common";

import {
  type ActivityForm,
  type ClientErrors,
  type GroupMode,
  STEPS,
  getKelompokByDesa,
  getInitialGroupMode,
  validateActivity,
} from "./form/FormComponents";

import ActivityInfoStep from "./form/ActivityInfoStep";
import TargetStep from "./form/TargetStep";
import ConfirmationStep from "./form/ConfirmationStep";
import FormFooter from "./form/FormFooter";

type Props = {
  mode: "add" | "edit";
  initialData?: Kegiatan;
  desaAdmin: string | null;
  isSuperAdmin: boolean;
  fieldErrors: FieldErrors;
  error: string;
  loading: boolean;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void | Promise<void>;
  onClose: () => void;
};

type KelasOption =
  | (typeof UMUM_KELAS_OPTIONS)[number]
  | (typeof PONDOK_KELAS_OPTIONS)[number];

const isUmumKelas = (kelas: string): boolean =>
  (UMUM_KELAS_OPTIONS as readonly string[]).includes(kelas);

const getJenjangByKelas = (kelas: string): string[] => {
  if (!isUmumKelas(kelas)) return [];

  return [...(JENJANG_BY_KELAS[kelas as keyof typeof JENJANG_BY_KELAS] ?? [])];
};

export default function KegiatanFormModal({
  mode,
  initialData,
  desaAdmin,
  isSuperAdmin,
  fieldErrors,
  error,
  loading,
  onSubmit,
  onClose,
}: Props) {
  const navigationLockRef = useRef(false);
  const submitLockRef = useRef(false);

  // --------------------------------------------------
  // Initial data
  // --------------------------------------------------

  const initialDesa = useMemo<string[]>(() => {
    if (!isSuperAdmin) {
      return desaAdmin ? [desaAdmin] : [];
    }

    return (initialData?.desa ?? []).filter((desa) =>
      (DESA_OPTIONS as readonly string[]).includes(desa),
    );
  }, [isSuperAdmin, initialData?.desa, desaAdmin]);

  const initialAsalPeserta = useMemo<string[]>(() => {
    const asal = initialData?.asal_peserta?.length
      ? initialData.asal_peserta
      : ["Umum"];

    return isSuperAdmin ? [...asal] : ["Umum"];
  }, [initialData?.asal_peserta, isSuperAdmin]);

  // --------------------------------------------------
  // Form state
  // --------------------------------------------------

  const [currentStep, setCurrentStep] = useState(1);
  const [stepError, setStepError] = useState("");
  const [clientErrors, setClientErrors] = useState<ClientErrors>({});

  const [activity, setActivity] = useState<ActivityForm>({
    nama: initialData?.nama ?? "",
    tanggal_mulai: initialData?.tanggal_mulai ?? "",
    tanggal_selesai: initialData?.tanggal_selesai ?? "",
    jam_mulai: initialData?.jam_mulai?.slice(0, 5) ?? "",
    jam_selesai: initialData?.jam_selesai?.slice(0, 5) ?? "",
    lokasi: initialData?.lokasi ?? "",
  });

  const [selectedDesa, setSelectedDesa] = useState<string[]>(initialDesa);

  const [selectedAsalPeserta, setSelectedAsalPeserta] =
    useState<string[]>(initialAsalPeserta);

  const [groupMode, setGroupMode] = useState<GroupMode>(() =>
    getInitialGroupMode(initialData),
  );

  const [selectedKelompok, setSelectedKelompok] = useState<string[]>(
    initialData?.kelompok ?? [],
  );

  const [selectedKelas, setSelectedKelas] = useState<string[]>(
    initialData?.kelas ?? [],
  );

  const initialJenjang = initialData?.jenjang ?? [];

  const [selectedJenjang, setSelectedJenjang] =
    useState<string[]>(initialJenjang);

  const [jenjangMode, setJenjangMode] = useState<GroupMode>(
    initialJenjang.length > 0 ? "specific" : "all",
  );

  const [jenisKelamin, setJenisKelamin] = useState(
    initialData?.jenis_kelamin ?? "",
  );

  // --------------------------------------------------
  // Derived target data
  // --------------------------------------------------

  const isUmumSelected = selectedAsalPeserta.includes("Umum");
  const isPondokSelected = selectedAsalPeserta.includes("Pondok");

  const isPondokOnly = isPondokSelected && !isUmumSelected;

  const availableKelas = useMemo<KelasOption[]>(() => {
    const result: KelasOption[] = [];

    if (isUmumSelected) {
      result.push(...UMUM_KELAS_OPTIONS);
    }

    if (isPondokSelected) {
      result.push(...PONDOK_KELAS_OPTIONS);
    }

    return [...new Set(result)];
  }, [isUmumSelected, isPondokSelected]);

  const allKelasSelected =
    availableKelas.length > 0 &&
    availableKelas.every((kelas) => selectedKelas.includes(kelas));

  const selectedKelasEffective: KelasOption[] =
    selectedKelas.length === 0 || allKelasSelected
      ? [...availableKelas]
      : availableKelas.filter((kelas) => selectedKelas.includes(kelas));

  const availableJenjang = useMemo<string[]>(() => {
    if (!isUmumSelected) return [];

    return [
      ...new Set(
        selectedKelasEffective.flatMap((kelas) => getJenjangByKelas(kelas)),
      ),
    ];
  }, [isUmumSelected, selectedKelasEffective]);

  const effectiveJenjang = selectedJenjang.filter((jenjang) =>
    availableJenjang.includes(jenjang),
  );

  const allJenjangSelected =
    availableJenjang.length > 0 &&
    availableJenjang.every((jenjang) => effectiveJenjang.includes(jenjang));

  const availableKelompok = useMemo(
    () => getKelompokByDesa(selectedDesa),
    [selectedDesa],
  );

  const effectiveKelompok = selectedKelompok.filter((kelompok) =>
    availableKelompok.includes(kelompok),
  );

  const allKelompokSelected =
    availableKelompok.length > 0 &&
    availableKelompok.every((kelompok) => effectiveKelompok.includes(kelompok));

  const kelasLabel =
    selectedKelas.length === 0 || allKelasSelected
      ? "Semua kelas"
      : `${selectedKelasEffective.length} kelas`;

  const jenjangLabel =
    !isUmumSelected || jenjangMode === "all" || allJenjangSelected
      ? "Semua jenjang"
      : `${effectiveJenjang.length} jenjang`;

  const jenisKelaminLabel = jenisKelamin || "Semua peserta";

  const asalPesertaLabel =
    selectedAsalPeserta.length === ASAL_PESERTA_OPTIONS.length
      ? "Umum dan Pondok"
      : selectedAsalPeserta.join(", ") || "Belum dipilih";

  // --------------------------------------------------
  // Activity handlers
  // --------------------------------------------------

  function updateActivity(field: keyof ActivityForm, value: string) {
    const nextActivity = {
      ...activity,
      [field]: value,
    };

    setActivity(nextActivity);

    setClientErrors((current) => {
      const validation = validateActivity(nextActivity);

      const nextErrors: ClientErrors = {
        ...current,
        [field]: validation[field],
      };

      if (
        (field === "tanggal_mulai" || field === "tanggal_selesai") &&
        current.tanggal_selesai
      ) {
        nextErrors.tanggal_selesai = validation.tanggal_selesai;
      }

      if (
        (field === "jam_mulai" || field === "jam_selesai") &&
        current.jam_selesai
      ) {
        nextErrors.jam_selesai = validation.jam_selesai;
      }

      return nextErrors;
    });

    setStepError("");
  }

  // --------------------------------------------------
  // Target handlers
  // --------------------------------------------------

  function toggleAsalPeserta(asal: string) {
    if (!isSuperAdmin && asal === "Pondok") return;

    const nextAsal = selectedAsalPeserta.includes(asal)
      ? selectedAsalPeserta.filter((item) => item !== asal)
      : [...selectedAsalPeserta, asal];

    const nextAvailableKelas: KelasOption[] = [];

    if (nextAsal.includes("Umum")) {
      nextAvailableKelas.push(...UMUM_KELAS_OPTIONS);
    }

    if (nextAsal.includes("Pondok")) {
      nextAvailableKelas.push(...PONDOK_KELAS_OPTIONS);
    }

    const uniqueAvailableKelas = [...new Set(nextAvailableKelas)];

    const previousWasAll =
      selectedKelas.length === 0 ||
      (availableKelas.length > 0 &&
        availableKelas.every((kelas) => selectedKelas.includes(kelas)));

    setSelectedAsalPeserta(nextAsal);

    setSelectedKelas((current) => {
      if (previousWasAll) return [];

      const retained = current.filter((kelas) =>
        uniqueAvailableKelas.includes(kelas as KelasOption),
      );

      return retained;
    });

    if (!nextAsal.includes("Umum")) {
      setSelectedJenjang([]);
      setJenjangMode("all");
    } else {
      const nextJenjang = uniqueAvailableKelas.flatMap((kelas) =>
        getJenjangByKelas(kelas),
      );

      setSelectedJenjang((current) =>
        current.filter((jenjang) => nextJenjang.includes(jenjang)),
      );
    }

    setStepError("");
  }

  function toggleDesa(desa: string) {
    const nextDesa = selectedDesa.includes(desa)
      ? selectedDesa.filter((item) => item !== desa)
      : [...selectedDesa, desa];

    const nextAvailable = getKelompokByDesa(nextDesa);

    const addedDesa = nextDesa.filter((item) => !selectedDesa.includes(item));

    setSelectedDesa(nextDesa);

    setSelectedKelompok((current) => {
      const retained = current.filter((item) => nextAvailable.includes(item));

      if (groupMode === "all") return retained;

      return [
        ...new Set([...retained, ...getKelompokByDesa(addedDesa)]),
      ].filter((item) => nextAvailable.includes(item));
    });

    setStepError("");
  }

  function changeGroupMode(nextMode: GroupMode) {
    if (loading || nextMode === groupMode) return;

    if (nextMode === "specific" && groupMode === "all") {
      setSelectedKelompok(availableKelompok);
    }

    setGroupMode(nextMode);
    setStepError("");
  }

  function toggleKelompok(kelompok: string) {
    setSelectedKelompok((current) =>
      current.includes(kelompok)
        ? current.filter((item) => item !== kelompok)
        : [...current, kelompok],
    );

    setStepError("");
  }

  function toggleAllKelompok() {
    setSelectedKelompok((current) =>
      allKelompokSelected
        ? current.filter((item) => !availableKelompok.includes(item))
        : [
            ...new Set([
              ...current.filter((item) => availableKelompok.includes(item)),
              ...availableKelompok,
            ]),
          ],
    );

    setStepError("");
  }

  function toggleKelas(kelas: KelasOption) {
    const nextKelas = selectedKelasEffective.includes(kelas)
      ? selectedKelasEffective.filter((item) => item !== kelas)
      : [...selectedKelasEffective, kelas];

    const normalizedKelas =
      nextKelas.length === availableKelas.length ? [] : nextKelas;

    const nextAvailableJenjang = [
      ...new Set(nextKelas.flatMap((item) => getJenjangByKelas(item))),
    ];

    setSelectedKelas(normalizedKelas);

    setSelectedJenjang((current) => {
      const retained = current.filter((jenjang) =>
        nextAvailableJenjang.includes(jenjang),
      );

      if (jenjangMode === "all") return [];

      const addedKelas = nextKelas.filter(
        (item) => !selectedKelasEffective.includes(item),
      );

      const addedJenjang = addedKelas.flatMap((item) =>
        getJenjangByKelas(item),
      );

      return [...new Set([...retained, ...addedJenjang])].filter((jenjang) =>
        nextAvailableJenjang.includes(jenjang),
      );
    });

    setStepError("");
  }

  function toggleAllKelas() {
    if (selectedKelas.length === 0 || allKelasSelected) return;

    setSelectedKelas([]);
    setSelectedJenjang([]);
    setJenjangMode("all");
    setStepError("");
  }

  function changeJenjangMode(nextMode: GroupMode) {
    if (loading || nextMode === jenjangMode) return;

    if (nextMode === "specific" && jenjangMode === "all") {
      setSelectedJenjang(availableJenjang);
    } else if (nextMode === "all") {
      setSelectedJenjang([]);
    }

    setJenjangMode(nextMode);
    setStepError("");
  }

  function toggleJenjang(jenjang: string) {
    setSelectedJenjang((current) => {
      const currentEffective =
        jenjangMode === "all"
          ? availableJenjang
          : current.filter((item) => availableJenjang.includes(item));

      return currentEffective.includes(jenjang)
        ? currentEffective.filter((item) => item !== jenjang)
        : [...currentEffective, jenjang];
    });

    setJenjangMode("specific");
    setStepError("");
  }

  function toggleAllJenjang() {
    setSelectedJenjang(allJenjangSelected ? [] : [...availableJenjang]);

    setJenjangMode("specific");
    setStepError("");
  }

  function toggleAllJenjangForKelas(kelas: string) {
    const jenjangKelas = getJenjangByKelas(kelas);

    const currentEffective =
      jenjangMode === "all" ? availableJenjang : effectiveJenjang;

    const allSelected = jenjangKelas.every((item) =>
      currentEffective.includes(item),
    );

    const next = allSelected
      ? currentEffective.filter((item) => !jenjangKelas.includes(item))
      : [...new Set([...currentEffective, ...jenjangKelas])];

    setSelectedJenjang(next);
    setJenjangMode("specific");
    setStepError("");
  }

  // --------------------------------------------------
  // Validation
  // --------------------------------------------------

  function validateTarget(): boolean {
    if (selectedAsalPeserta.length === 0) {
      setStepError("Pilih minimal satu asal peserta: Umum atau Pondok.");
      return false;
    }

    if (!isSuperAdmin && isPondokSelected) {
      setStepError("Admin desa hanya dapat menargetkan peserta Umum.");
      return false;
    }

    if (isUmumSelected && selectedDesa.length === 0) {
      setStepError("Pilih setidaknya satu desa sebagai sasaran kegiatan.");
      return false;
    }

    if (
      isUmumSelected &&
      groupMode === "specific" &&
      effectiveKelompok.length === 0
    ) {
      setStepError("Pilih setidaknya satu kelompok atau pilih semua kelompok.");
      return false;
    }

    if (isUmumSelected && jenjangMode === "specific") {
      if (effectiveJenjang.length === 0) {
        setStepError("Pilih minimal satu jenjang atau pilih semua jenjang.");
        return false;
      }

      for (const kelas of selectedKelasEffective) {
        const jenjangKelas = getJenjangByKelas(kelas);

        if (
          jenjangKelas.length > 0 &&
          !jenjangKelas.some((jenjang) => effectiveJenjang.includes(jenjang))
        ) {
          setStepError(`Pilih minimal satu jenjang untuk kelas ${kelas}.`);
          return false;
        }
      }
    }

    return true;
  }

  function validateCurrentStep(): boolean {
    setStepError("");

    if (currentStep === 1) {
      const errors = validateActivity(activity);

      setClientErrors(errors);

      if (Object.keys(errors).length > 0) {
        setStepError("Periksa kembali informasi kegiatan yang bertanda merah.");
        return false;
      }

      return true;
    }

    if (currentStep === 2) {
      return validateTarget();
    }

    return true;
  }

  // --------------------------------------------------
  // Navigation
  // --------------------------------------------------

  function goToStep(nextStep: number) {
    if (
      loading ||
      submitLockRef.current ||
      navigationLockRef.current ||
      nextStep < 1 ||
      nextStep > 3 ||
      nextStep === currentStep
    ) {
      return;
    }

    navigationLockRef.current = true;

    setCurrentStep(nextStep);
    setStepError("");

    requestAnimationFrame(() => {
      navigationLockRef.current = false;
    });
  }

  function handleNext() {
    if (
      loading ||
      submitLockRef.current ||
      navigationLockRef.current ||
      currentStep >= 3
    ) {
      return;
    }

    if (!validateCurrentStep()) return;

    navigationLockRef.current = true;

    setCurrentStep((current) => current + 1);
    setStepError("");

    requestAnimationFrame(() => {
      navigationLockRef.current = false;
    });
  }

  // --------------------------------------------------
  // Submit and close
  // --------------------------------------------------

  async function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      currentStep !== 3 ||
      loading ||
      submitLockRef.current ||
      navigationLockRef.current
    ) {
      return;
    }

    const errors = validateActivity(activity);

    setClientErrors(errors);

    if (Object.keys(errors).length > 0) {
      setStepError(
        "Informasi kegiatan belum lengkap atau belum valid. Silakan kembali ke langkah pertama.",
      );
      return;
    }

    if (!validateTarget()) return;

    setStepError("");
    submitLockRef.current = true;

    try {
      await onSubmit(event);
    } catch (submitError) {
      console.error("Gagal menyimpan kegiatan:", submitError);

      setStepError(
        "Terjadi kesalahan saat menyimpan kegiatan. Silakan coba kembali.",
      );
    } finally {
      submitLockRef.current = false;
    }
  }

  function handleClose() {
    if (loading || submitLockRef.current) return;

    onClose();
  }

  function getFieldError(field: keyof ActivityForm) {
    return clientErrors[field] || fieldErrors[field];
  }

  const jenjangFieldError = fieldErrors.jenjang;

  const canSubmit =
    !loading &&
    !submitLockRef.current &&
    selectedAsalPeserta.length > 0 &&
    (!isUmumSelected ||
      (selectedDesa.length > 0 &&
        (groupMode !== "specific" || effectiveKelompok.length > 0))) &&
    (!isUmumSelected ||
      jenjangMode !== "specific" ||
      (effectiveJenjang.length > 0 &&
        selectedKelasEffective.every((kelas) => {
          const options = getJenjangByKelas(kelas);

          return (
            options.length === 0 ||
            options.some((jenjang) => effectiveJenjang.includes(jenjang))
          );
        })));

  // --------------------------------------------------
  // Form
  // --------------------------------------------------

  return (
    <ModalWrapper
      onClose={handleClose}
      ariaLabel={mode === "add" ? "Tambah kegiatan" : "Ubah kegiatan"}
      size="lg"
    >
      <form
        onSubmit={handleFormSubmit}
        noValidate
        className="flex max-h-[90dvh] min-h-0 w-full flex-col overflow-hidden bg-card-bg"
      >
        {/* Hidden inputs */}

        {selectedAsalPeserta.map((asal) => (
          <input
            key={`hidden-asal-${asal}`}
            type="hidden"
            name="asal_peserta"
            value={asal}
          />
        ))}

        {isUmumSelected &&
          selectedDesa.map((desa) => (
            <input
              key={`hidden-desa-${desa}`}
              type="hidden"
              name="desa"
              value={desa}
            />
          ))}

        {isUmumSelected &&
          groupMode === "specific" &&
          effectiveKelompok.map((kelompok) => (
            <input
              key={`hidden-kelompok-${kelompok}`}
              type="hidden"
              name="kelompok"
              value={kelompok}
            />
          ))}

        {selectedKelasEffective.map((kelas) => (
          <input
            key={`hidden-kelas-${kelas}`}
            type="hidden"
            name="kelas"
            value={kelas}
          />
        ))}

        {isUmumSelected &&
          (jenjangMode === "all" ? availableJenjang : effectiveJenjang).map(
            (jenjang) => (
              <input
                key={`hidden-jenjang-${jenjang}`}
                type="hidden"
                name="jenjang"
                value={jenjang}
              />
            ),
          )}

        <input type="hidden" name="jenis_kelamin" value={jenisKelamin} />

        {/* Header */}

        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border-green px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="min-w-0">
              <h2 className="text-ui-lg font-semibold leading-5 text-primary-text">
                {mode === "add" ? "Tambah Kegiatan" : "Edit Kegiatan"}
              </h2>

              <p className="mt-0.5 text-ui-sm text-secondary-text">
                Langkah {currentStep} dari 3
              </p>
            </div>
          </div>
        </header>

        {/* Step indicator */}

        <div className="shrink-0 border-b border-border-green px-4 py-3 sm:px-5">
          <div className="grid grid-cols-3 gap-3">
            {STEPS.map((step) => {
              const active = currentStep === step.number;
              const completed = currentStep > step.number;
              const canVisit = step.number < currentStep;

              return (
                <button
                  key={step.number}
                  type="button"
                  onClick={() => {
                    if (canVisit) {
                      goToStep(step.number);
                    }
                  }}
                  disabled={loading || !canVisit}
                  aria-current={active ? "step" : undefined}
                  className="min-w-0 text-left disabled:cursor-default"
                >
                  <div
                    className={`mb-2 h-1 rounded-full ${
                      completed || active
                        ? "bg-primary-green"
                        : "bg-border-green"
                    }`}
                  />

                  <div className="flex min-w-0 items-center gap-1.5">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-ui-xs font-semibold ${
                        active || completed
                          ? "bg-primary-green text-white"
                          : "bg-main-bg text-secondary-text"
                      }`}
                    >
                      {completed ? "✓" : step.number}
                    </span>

                    <span
                      className={`truncate text-ui-sm font-semibold ${
                        active ? "text-primary-green" : "text-secondary-text"
                      }`}
                    >
                      {step.title}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step content */}

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
          <ActivityInfoStep
            hidden={currentStep !== 1}
            activity={activity}
            loading={loading}
            fieldErrors={fieldErrors}
            getFieldError={getFieldError}
            updateActivity={updateActivity}
          />

          <TargetStep
            hidden={currentStep !== 2}
            loading={loading}
            isSuperAdmin={isSuperAdmin}
            desaAdmin={desaAdmin}
            selectedAsalPeserta={selectedAsalPeserta}
            toggleAsalPeserta={toggleAsalPeserta}
            selectedDesa={selectedDesa}
            toggleDesa={toggleDesa}
            selectedKelompok={selectedKelompok}
            effectiveKelompok={effectiveKelompok}
            availableKelompok={availableKelompok}
            allKelompokSelected={allKelompokSelected}
            groupMode={groupMode}
            changeGroupMode={changeGroupMode}
            toggleKelompok={toggleKelompok}
            toggleAllKelompok={toggleAllKelompok}
            availableKelas={availableKelas}
            selectedKelasEffective={selectedKelasEffective}
            selectedKelas={selectedKelas}
            allKelasSelected={allKelasSelected}
            kelasLabel={kelasLabel}
            toggleKelas={toggleKelas}
            toggleAllKelas={toggleAllKelas}
            isUmumSelected={isUmumSelected}
            isPondokSelected={isPondokSelected}
            isPondokOnly={isPondokOnly}
            availableJenjang={availableJenjang}
            effectiveJenjang={effectiveJenjang}
            allJenjangSelected={allJenjangSelected}
            jenjangMode={jenjangMode}
            jenjangLabel={jenjangLabel}
            changeJenjangMode={changeJenjangMode}
            toggleJenjang={toggleJenjang}
            toggleAllJenjang={toggleAllJenjang}
            toggleAllJenjangForKelas={toggleAllJenjangForKelas}
            jenisKelamin={jenisKelamin}
            setJenisKelamin={setJenisKelamin}
            fieldErrors={fieldErrors}
            jenjangFieldError={jenjangFieldError}
            setStepError={setStepError}
          />

          <ConfirmationStep
            hidden={currentStep !== 3}
            activity={activity}
            selectedAsalPeserta={selectedAsalPeserta}
            asalPesertaLabel={asalPesertaLabel}
            selectedDesa={selectedDesa}
            isUmumSelected={isUmumSelected}
            groupMode={groupMode}
            effectiveKelompok={effectiveKelompok}
            selectedKelasEffective={selectedKelasEffective}
            kelasLabel={kelasLabel}
            jenjangMode={jenjangMode}
            jenjangLabel={jenjangLabel}
            effectiveJenjang={effectiveJenjang}
            jenisKelaminLabel={jenisKelaminLabel}
            goToStep={goToStep}
            loading={loading}
          />

          {(stepError || error) && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-status-danger/20 bg-status-danger-bg px-3 py-2.5 text-ui-sm leading-4 text-status-danger"
            >
              {stepError || error}
            </div>
          )}
        </div>

        {/* Footer */}

        <FormFooter
          currentStep={currentStep}
          mode={mode}
          loading={loading}
          canSubmit={canSubmit}
          handleClose={handleClose}
          handleNext={handleNext}
          goToStep={goToStep}
        />
      </form>
    </ModalWrapper>
  );
}
