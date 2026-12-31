"use client";

import { useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";

import type {
  Kegiatan,
  FieldErrors,
  PanitiaInput,
} from "../../backend/kegiatan/types";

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

import ActivityInfoStep, {
  type ActivitySesiForm,
} from "./form/ActivityInfoStep";

import TargetStep from "./form/TargetStep";
import CommitteeStep, { type PanitiaOption } from "./form/ComitteeStep";
import ConfirmationStep from "./form/ConfirmationStep";
import FormFooter from "./form/FormFooter";

type Props = {
  mode: "add" | "edit";
  initialData?: Kegiatan;
  initialPanitia?: PanitiaInput[];
  anggotaPanitia: PanitiaOption[];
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

type KegiatanWithSesi = Kegiatan & {
  sesi?: {
    id: number;
    kegiatan_id: number;
    nama_sesi: string;
    urutan: number;
    mulai_at: string;
    selesai_at: string;
  }[];
};

const isUmumKelas = (kelas: string): boolean =>
  (UMUM_KELAS_OPTIONS as readonly string[]).includes(kelas);

const getJenjangByKelas = (kelas: string): string[] => {
  if (!isUmumKelas(kelas)) return [];

  return [...(JENJANG_BY_KELAS[kelas as keyof typeof JENJANG_BY_KELAS] ?? [])];
};

function toDateTimeLocal(value: string): string {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const offset = date.getTimezoneOffset() * 60_000;

  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function toLocalDateTime(tanggal: string, jam: string): string {
  if (!tanggal || !jam) return "";

  return `${tanggal.slice(0, 10)}T${jam.slice(0, 5)}`;
}

function createInitialSesi(initialData?: Kegiatan): ActivitySesiForm[] {
  const data = initialData as KegiatanWithSesi | undefined;

  if (data?.sesi?.length) {
    return [...data.sesi]
      .sort((a, b) => a.urutan - b.urutan)
      .map((item) => ({
        id: item.id,
        nama_sesi: item.nama_sesi,
        mulai_at: toDateTimeLocal(item.mulai_at),
        selesai_at: toDateTimeLocal(item.selesai_at),
      }));
  }

  if (
    initialData?.tanggal_mulai &&
    initialData?.tanggal_selesai &&
    initialData?.jam_mulai &&
    initialData?.jam_selesai
  ) {
    return [
      {
        nama_sesi: "Sesi 1",
        mulai_at: toLocalDateTime(
          initialData.tanggal_mulai,
          initialData.jam_mulai,
        ),
        selesai_at: toLocalDateTime(
          initialData.tanggal_selesai,
          initialData.jam_selesai,
        ),
      },
    ];
  }

  return [
    {
      nama_sesi: "Sesi 1",
      mulai_at: "",
      selesai_at: "",
    },
  ];
}

function createSesiPayload(
  sesi: ActivitySesiForm[],
  multiSesi: boolean,
  activity: ActivityForm,
) {
  const source: ActivitySesiForm[] = multiSesi
    ? sesi
    : [
        {
          nama_sesi: "Sesi 1",
          mulai_at: toLocalDateTime(activity.tanggal_mulai, activity.jam_mulai),
          selesai_at: toLocalDateTime(
            activity.tanggal_selesai,
            activity.jam_selesai,
          ),
        },
      ];

  return source.map((item, index) => ({
    ...(item.id ? { id: item.id } : {}),
    nama_sesi: item.nama_sesi.trim() || `Sesi ${index + 1}`,
    urutan: index + 1,
    mulai_at:
      item.mulai_at && Number.isFinite(new Date(item.mulai_at).getTime())
        ? new Date(item.mulai_at).toISOString()
        : "",
    selesai_at:
      item.selesai_at && Number.isFinite(new Date(item.selesai_at).getTime())
        ? new Date(item.selesai_at).toISOString()
        : "",
  }));
}

/**
 * Pada mode multi-sesi, tanggal dan jam utama hanya merupakan
 * representasi rentang keseluruhan kegiatan.
 *
 * Validasi detail jadwal dilakukan oleh validateSesi().
 */
function getActivityErrors(
  activity: ActivityForm,
  multiSesi: boolean,
): ClientErrors {
  const errors = validateActivity(activity);

  if (multiSesi) {
    delete errors.tanggal_mulai;
    delete errors.tanggal_selesai;
    delete errors.jam_mulai;
    delete errors.jam_selesai;
  }

  return errors;
}

export default function KegiatanFormModal({
  mode,
  initialData,
  initialPanitia = [],
  anggotaPanitia,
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

  const initialSesi = useMemo(
    () => createInitialSesi(initialData),
    [initialData],
  );

  const initialSesiData = (initialData as KegiatanWithSesi | undefined)?.sesi;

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

  const [multiSesi, setMultiSesi] = useState(
    (initialSesiData?.length ?? 0) > 1,
  );

  const [sesi, setSesi] = useState<ActivitySesiForm[]>(initialSesi);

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

  const [panitia, setPanitia] = useState<PanitiaInput[]>(() =>
    initialPanitia.map((item) => ({
      mudamudi_id: item.mudamudi_id,
      sie: item.sie ?? "",
    })),
  );
  
  const [selectedPanitiaIds, setSelectedPanitiaIds] = useState<number[]>([]);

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

  function updateActivity(field: keyof ActivityForm, value: string) {
    const nextActivity = {
      ...activity,
      [field]: value,
    };

    setActivity(nextActivity);

    setClientErrors((current) => {
      const validation = getActivityErrors(nextActivity, multiSesi);

      const nextErrors: ClientErrors = {
        ...current,
        [field]: validation[field],
      };

      if (field === "tanggal_mulai" || field === "tanggal_selesai") {
        nextErrors.tanggal_mulai = validation.tanggal_mulai;
        nextErrors.tanggal_selesai = validation.tanggal_selesai;
      }

      if (field === "jam_mulai" || field === "jam_selesai") {
        nextErrors.jam_mulai = validation.jam_mulai;
        nextErrors.jam_selesai = validation.jam_selesai;
      }

      return nextErrors;
    });

    setStepError("");
  }

  function validateSesi(): boolean {
    if (!multiSesi) return true;

    if (sesi.length < 2) {
      setStepError("Tambahkan minimal dua sesi presensi.");
      return false;
    }

    const normalized = sesi.map((item) => ({
      ...item,
      mulai: item.mulai_at ? new Date(item.mulai_at).getTime() : Number.NaN,
      selesai: item.selesai_at
        ? new Date(item.selesai_at).getTime()
        : Number.NaN,
    }));

    for (let index = 0; index < normalized.length; index += 1) {
      const item = normalized[index];

      if (!item.nama_sesi.trim()) {
        setStepError(`Nama sesi ${index + 1} belum diisi.`);
        return false;
      }

      if (item.nama_sesi.trim().length > 100) {
        setStepError(`Nama sesi ${index + 1} maksimal 100 karakter.`);
        return false;
      }

      if (!item.mulai_at || !item.selesai_at) {
        setStepError(`Lengkapi waktu mulai dan selesai sesi ${index + 1}.`);
        return false;
      }

      if (!Number.isFinite(item.mulai) || !Number.isFinite(item.selesai)) {
        setStepError(`Waktu sesi ${index + 1} tidak valid.`);
        return false;
      }

      if (item.selesai <= item.mulai) {
        setStepError(
          `Waktu selesai sesi ${index + 1} harus setelah waktu mulai.`,
        );
        return false;
      }

      if (index > 0 && item.mulai < normalized[index - 1].selesai) {
        setStepError(
          `Sesi ${index + 1} bertumpang tindih dengan sesi sebelumnya. Periksa kembali urutan waktunya.`,
        );
        return false;
      }
    }

    return true;
  }

  const sesiPayload = useMemo(
    () => createSesiPayload(sesi, multiSesi, activity),
    [sesi, multiSesi, activity],
  );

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

      return current.filter((kelas) =>
        uniqueAvailableKelas.includes(kelas as KelasOption),
      );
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
      const errors = getActivityErrors(activity, multiSesi);

      setClientErrors(errors);

      if (Object.keys(errors).length > 0) {
        setStepError("Periksa kembali informasi kegiatan yang bertanda merah.");
        return false;
      }

      if (!validateSesi()) {
        return false;
      }

      return true;
    }

    if (currentStep === 2) {
      return validateTarget();
    }

    return true;
  }

  function goToStep(nextStep: number) {
    if (
      loading ||
      submitLockRef.current ||
      navigationLockRef.current ||
      nextStep < 1 ||
      nextStep > 4 ||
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
      currentStep >= 4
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

  async function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      currentStep !== 4 ||
      loading ||
      submitLockRef.current ||
      navigationLockRef.current
    ) {
      return;
    }

    const errors = getActivityErrors(activity, multiSesi);

    setClientErrors(errors);

    if (Object.keys(errors).length > 0) {
      setStepError(
        "Informasi kegiatan belum lengkap atau belum valid. Silakan kembali ke langkah pertama.",
      );
      setCurrentStep(1);
      return;
    }

    if (!validateSesi()) {
      setStepError(
        "Pengaturan sesi presensi belum valid. Silakan periksa kembali.",
      );
      setCurrentStep(1);
      return;
    }

    if (!validateTarget()) {
      setCurrentStep(2);
      return;
    }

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
    selectedAsalPeserta.length > 0 &&
    (!multiSesi || sesi.length >= 2) &&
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
        <input type="hidden" name="panitia" value={JSON.stringify(panitia)} />

        <input type="hidden" name="sesi" value={JSON.stringify(sesiPayload)} />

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

        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border-green px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <h2 className="text-ui-lg font-semibold leading-5 text-primary-text">
              {mode === "add" ? "Tambah Kegiatan" : "Edit Kegiatan"}
            </h2>

            <p className="mt-0.5 text-ui-sm text-secondary-text">
              Langkah {currentStep} dari 4
            </p>
          </div>
        </header>

        <div className="shrink-0 border-b border-border-green px-4 py-3 sm:px-5">
          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            {STEPS.map((step) => {
              const active = currentStep === step.number;
              const completed = currentStep > step.number;
              const canVisit = step.number < currentStep;

              return (
                <button
                  key={step.number}
                  type="button"
                  onClick={() => {
                    if (canVisit) goToStep(step.number);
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
                      className={`truncate text-ui-xs font-semibold sm:text-ui-sm ${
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

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
          <ActivityInfoStep
            hidden={currentStep !== 1}
            activity={activity}
            loading={loading}
            fieldErrors={fieldErrors}
            getFieldError={getFieldError}
            updateActivity={updateActivity}
            multiSesi={multiSesi}
            sesi={sesi}
            onMultiSesiChange={setMultiSesi}
            onSesiChange={setSesi}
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

          <CommitteeStep
            hidden={currentStep !== 3}
            loading={loading}
            anggota={anggotaPanitia}
            panitia={panitia}
            onChange={setPanitia}
            selectedIds={selectedPanitiaIds}
            onSelectedIdsChange={setSelectedPanitiaIds}
          />

          <ConfirmationStep
            hidden={currentStep !== 4}
            activity={activity}
            multiSesi={multiSesi}
            sesi={sesi}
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
