"use client";

import { useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";

import type { Kegiatan, FieldErrors } from "../../backend/kegiatan/types";

import {
  DESA_OPTIONS,
  JENIS_KELAMIN_OPTIONS,
  KELAS_OPTIONS,
  KELOMPOK_BY_DESA,
  ASAL_PESERTA_OPTIONS,
} from "../../backend/mudamudi/constants";

import {
  ModalWrapper,
  Button,
  IconButton,
  PlusIcon,
  EditIcon,
  CloseIcon,
  CheckIcon,
  InfoIcon,
  CalendarIcon,
  LocationIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  AlertTriangleIcon,
} from "../common";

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

type GroupMode = "all" | "specific";
type KelasOption = (typeof KELAS_OPTIONS)[number];

type ActivityForm = {
  nama: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  jam_mulai: string;
  jam_selesai: string;
  lokasi: string;
};

type ClientErrors = Partial<Record<keyof ActivityForm, string>>;

const STEPS = [
  { number: 1, title: "Informasi Kegiatan", description: "Informasi dasar" },
  { number: 2, title: "Sasaran Kegiatan", description: "Kriteria peserta" },
  { number: 3, title: "Konfirmasi", description: "Periksa kembali" },
];

const JENJANG_BY_KELAS: Record<string, string[]> = {
  PAUD: ["Belum Sekolah", "PAUD"],
  TK: ["TK"],
  "Caberawit A": ["SD-1", "SD-2", "SD-3"],
  "Caberawit B": ["SD-4", "SD-5", "SD-6"],
  "Pra Remaja": ["SMP-1", "SMP-2", "SMP-3"],
  Remaja: ["SMA-1", "SMA-2", "SMA-3"],
  "Usia Nikah": ["Kuliah", "Kerja"],
  MT: ["MT"],
};

const styles = {
  section:
    "rounded-xl border border-border-green bg-card-bg p-3.5 shadow-xs sm:p-4",
  sectionTitle: "text-ui-lg font-semibold tracking-tight text-primary-text",
  description: "text-ui-sm leading-4 text-secondary-text",
  label: "mb-1.5 block text-ui-sm font-semibold leading-4 text-primary-text",
  input:
    "h-9 w-full min-w-0 rounded-xl border border-border-green bg-white px-3 text-ui-sm text-primary-text outline-none transition placeholder:text-secondary-text/70 focus:border-primary-green focus:ring-2 focus:ring-accent-green/20 disabled:cursor-not-allowed disabled:bg-main-bg",
  option:
    "flex min-h-8 min-w-0 cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-1.5 transition",
  optionText: "min-w-0 wrap-break-word text-ui-sm leading-4 text-primary-text",
  subheading: "text-ui-sm font-semibold text-primary-text",
  action:
    "shrink-0 text-ui-sm font-semibold text-primary-green transition hover:text-hover-green disabled:cursor-not-allowed disabled:opacity-50",
  selected: "border-primary-green bg-light-green text-primary-green",
  unselected:
    "border-border-green bg-white text-primary-text hover:border-accent-green/50 hover:bg-main-bg",
};

function getKelompokByDesa(desa: string[]): string[] {
  const result = new Set<string>();

  for (const namaDesa of desa) {
    const daftar = KELOMPOK_BY_DESA[namaDesa as keyof typeof KELOMPOK_BY_DESA];

    daftar?.forEach((kelompok) => result.add(kelompok));
  }

  return [...result];
}

function getInitialGroupMode(initialData: Kegiatan | undefined): GroupMode {
  return !initialData?.kelompok || initialData.kelompok.length === 0
    ? "all"
    : "specific";
}

function formatDate(value: string): string {
  if (!value) return "Belum diisi";

  const [year, month, day] = value.split("-");
  if (!year || !month || !day) return value;

  const date = new Date(Number(year), Number(month) - 1, Number(day));

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatTime(value: string): string {
  return value ? value.slice(0, 5) : "Belum diisi";
}

function validateActivity(activity: ActivityForm): ClientErrors {
  const errors: ClientErrors = {};

  if (!activity.nama.trim()) {
    errors.nama = "Nama kegiatan wajib diisi.";
  }

  if (!activity.tanggal_mulai) {
    errors.tanggal_mulai = "Tanggal mulai wajib diisi.";
  }

  if (!activity.tanggal_selesai) {
    errors.tanggal_selesai = "Tanggal selesai wajib diisi.";
  }

  if (
    activity.tanggal_mulai &&
    activity.tanggal_selesai &&
    activity.tanggal_selesai < activity.tanggal_mulai
  ) {
    errors.tanggal_selesai =
      "Tanggal selesai harus setelah atau sama dengan tanggal mulai.";
  }

  if (!activity.jam_mulai) {
    errors.jam_mulai = "Jam mulai wajib diisi.";
  }

  if (!activity.jam_selesai) {
    errors.jam_selesai = "Jam selesai wajib diisi.";
  }

  if (
    activity.tanggal_mulai &&
    activity.tanggal_selesai &&
    activity.tanggal_mulai === activity.tanggal_selesai &&
    activity.jam_mulai &&
    activity.jam_selesai &&
    activity.jam_selesai <= activity.jam_mulai
  ) {
    errors.jam_selesai =
      "Jika tanggalnya sama, jam selesai harus setelah jam mulai.";
  }

  if (!activity.lokasi.trim()) {
    errors.lokasi = "Lokasi wajib diisi.";
  }

  return errors;
}

function SectionHeading({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-3 flex items-center gap-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-light-green text-primary-green">
        {icon}
      </span>
      <div className="min-w-0">
        <h3 className="text-ui-lg font-bold leading-4 text-primary-text">
          {title}
        </h3>
        <p className="text-ui-xs leading-4 text-secondary-text">
          {description}
        </p>
      </div>
    </div>
  );
}

function ChoiceLabel({
  checked,
  disabled,
  children,
}: {
  checked: boolean;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <label
      className={`${styles.option} ${
        checked ? styles.selected : styles.unselected
      } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
    >
      {children}
    </label>
  );
}

function ModeOption({
  checked,
  disabled,
  title,
  description,
  onClick,
}: {
  checked: boolean;
  disabled: boolean;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={checked}
      className={`flex min-h-13 min-w-0 cursor-pointer items-start gap-2 rounded-xl border p-2.5 text-left transition ${
        checked ? styles.selected : styles.unselected
      } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
    >
      <span
        className={`mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${
          checked ? "border-primary-green" : "border-border-green"
        }`}
      >
        {checked && (
          <span className="h-1.5 w-1.5 rounded-full bg-primary-green" />
        )}
      </span>
      <span className="min-w-0">
        <span className="block wrap-break-word text-ui-sm font-semibold text-primary-text">
          {title}
        </span>
        <span className="mt-1 block text-ui-sm leading-4 text-secondary-text">
          {description}
        </span>
      </span>
    </button>
  );
}

function SummaryValue({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <p className="text-ui-sm text-secondary-text">{label}</p>
      <div className="mt-0.5 wrap-break-word text-ui-sm font-medium leading-4 text-primary-text">
        {children}
      </div>
    </div>
  );
}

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

  const initialDesa = useMemo<string[]>(() => {
    if (isSuperAdmin) {
      return (initialData?.desa ?? []).filter((desa) =>
        DESA_OPTIONS.includes(desa as (typeof DESA_OPTIONS)[number]),
      );
    }

    return desaAdmin ? [desaAdmin] : [];
  }, [isSuperAdmin, initialData?.desa, desaAdmin]);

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
  const [selectedAsalPeserta, setSelectedAsalPeserta] = useState<string[]>(
    initialData?.asal_peserta?.length ? initialData.asal_peserta : ["Umum"],
  );

  const [groupMode, setGroupMode] = useState<GroupMode>(() =>
    getInitialGroupMode(initialData),
  );

  const [selectedKelompok, setSelectedKelompok] = useState<string[]>(
    initialData?.kelompok ?? [],
  );

  const [selectedKelas, setSelectedKelas] = useState<string[]>(
    initialData?.kelas ?? [],
  );

  const initialJenjang =
    (initialData as Kegiatan & { jenjang?: string[] })?.jenjang ?? [];

  const [selectedJenjang, setSelectedJenjang] =
    useState<string[]>(initialJenjang);

  const [jenjangMode, setJenjangMode] = useState<GroupMode>(
    initialJenjang.length > 0 ? "specific" : "all",
  );

  const [jenisKelamin, setJenisKelamin] = useState(
    initialData?.jenis_kelamin ?? "",
  );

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

  const allKelasSelected =
    KELAS_OPTIONS.length > 0 &&
    KELAS_OPTIONS.every((kelas) => selectedKelas.includes(kelas));

  const selectedKelasEffective =
    selectedKelas.length === 0 || allKelasSelected
      ? [...KELAS_OPTIONS]
      : KELAS_OPTIONS.filter((kelas) => selectedKelas.includes(kelas));

  const availableJenjang = selectedKelasEffective.flatMap(
    (kelas) => JENJANG_BY_KELAS[kelas] ?? [],
  );

  const effectiveJenjang = selectedJenjang.filter((jenjang) =>
    availableJenjang.includes(jenjang),
  );

  const allJenjangSelected =
    availableJenjang.length > 0 &&
    availableJenjang.every((jenjang) => effectiveJenjang.includes(jenjang));

  const kelasLabel =
    selectedKelas.length === 0 || allKelasSelected
      ? "Semua kelas"
      : `${selectedKelasEffective.length} kelas`;

  const jenjangLabel =
    jenjangMode === "all" || allJenjangSelected
      ? "Semua jenjang"
      : `${effectiveJenjang.length} jenjang`;

  const jenisKelaminLabel = jenisKelamin || "Semua peserta";

  const asalPesertaLabel =
    selectedAsalPeserta.length === ASAL_PESERTA_OPTIONS.length
      ? "Umum dan Pondok"
      : selectedAsalPeserta.join(", ") || "Belum dipilih";

  const selectedKelasForSummary = selectedKelasEffective;

  function updateActivity(field: keyof ActivityForm, value: string) {
    const nextActivity = { ...activity, [field]: value };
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

  function toggleAsalPeserta(asal: string) {
    setSelectedAsalPeserta((current) =>
      current.includes(asal)
        ? current.filter((item) => item !== asal)
        : [...current, asal],
    );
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
      nextKelas.length === KELAS_OPTIONS.length ? [] : nextKelas;

    const addedKelas = nextKelas.filter(
      (item) => !selectedKelasEffective.includes(item),
    );

    const nextAvailableJenjang = nextKelas.flatMap(
      (item) => JENJANG_BY_KELAS[item] ?? [],
    );

    setSelectedKelas(normalizedKelas);

    setSelectedJenjang((current) => {
      const retained = current.filter((jenjang) =>
        nextAvailableJenjang.includes(jenjang),
      );

      if (jenjangMode === "all") return [];

      const addedJenjang = addedKelas.flatMap(
        (item) => JENJANG_BY_KELAS[item] ?? [],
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
        jenjangMode === "all" ? availableJenjang : current;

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
    const jenjangKelas = JENJANG_BY_KELAS[kelas] ?? [];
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

  function renderError(message?: string) {
    if (!message) return null;

    return (
      <p
        role="alert"
        className="mt-1.5 text-ui-sm leading-4 text-status-danger"
      >
        {message}
      </p>
    );
  }

  function getFieldError(field: keyof ActivityForm) {
    return clientErrors[field] || fieldErrors[field];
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
      if (selectedAsalPeserta.length === 0) {
        setStepError("Pilih minimal satu asal peserta: Umum atau Pondok.");
        return false;
      }

      if (selectedDesa.length === 0) {
        setStepError("Pilih setidaknya satu desa sebagai sasaran kegiatan.");
        return false;
      }

      if (groupMode === "specific" && effectiveKelompok.length === 0) {
        setStepError(
          "Pilih setidaknya satu kelompok atau pilih semua kelompok.",
        );
        return false;
      }

      if (jenjangMode === "specific") {
        if (effectiveJenjang.length === 0) {
          setStepError("Pilih minimal satu jenjang atau pilih semua jenjang.");
          return false;
        }

        for (const kelas of selectedKelasEffective) {
          const jenjangKelas = JENJANG_BY_KELAS[kelas] ?? [];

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

    return true;
  }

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

    if (selectedAsalPeserta.length === 0) {
      setStepError("Pilih minimal satu asal peserta: Umum atau Pondok.");
      return;
    }

    if (selectedDesa.length === 0) {
      setStepError("Pilih setidaknya satu desa sebagai sasaran kegiatan.");
      return;
    }

    if (groupMode === "specific" && effectiveKelompok.length === 0) {
      setStepError("Pilih setidaknya satu kelompok atau pilih semua kelompok.");
      return;
    }

    if (jenjangMode === "specific") {
      if (effectiveJenjang.length === 0) {
        setStepError("Pilih minimal satu jenjang.");
        return;
      }

      for (const kelas of selectedKelasEffective) {
        const jenjangKelas = JENJANG_BY_KELAS[kelas] ?? [];

        if (
          jenjangKelas.length > 0 &&
          !jenjangKelas.some((jenjang) => effectiveJenjang.includes(jenjang))
        ) {
          setStepError(`Pilih minimal satu jenjang untuk kelas ${kelas}.`);
          return;
        }
      }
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

  const jenjangFieldError = (fieldErrors as FieldErrors & { jenjang?: string })
    .jenjang;

  const canSubmit =
    !loading &&
    !submitLockRef.current &&
    selectedAsalPeserta.length > 0 &&
    selectedDesa.length > 0 &&
    (groupMode !== "specific" || effectiveKelompok.length > 0) &&
    (jenjangMode !== "specific" ||
      (effectiveJenjang.length > 0 &&
        selectedKelasEffective.every((kelas) => {
          const options = JENJANG_BY_KELAS[kelas] ?? [];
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
        {/* Hidden inputs untuk data sasaran */}
        {selectedAsalPeserta.map((asal) => (
          <input
            key={`hidden-asal-${asal}`}
            type="hidden"
            name="asal_peserta"
            value={asal}
          />
        ))}

        {selectedDesa.map((desa) => (
          <input
            key={`hidden-desa-${desa}`}
            type="hidden"
            name="desa"
            value={desa}
          />
        ))}

        {groupMode === "specific" &&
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

        {(jenjangMode === "all" ? availableJenjang : effectiveJenjang).map(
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
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                mode === "add"
                  ? "bg-light-green text-primary-green"
                  : "bg-status-info-bg text-status-info"
              }`}
            >
              {mode === "add" ? (
                <PlusIcon className="h-4 w-4" />
              ) : (
                <EditIcon className="h-4 w-4" />
              )}
            </span>

            <div className="min-w-0">
              <h2 className="text-ui-lg font-semibold leading-5 text-primary-text">
                {mode === "add" ? "Tambah Kegiatan" : "Edit Kegiatan"}
              </h2>
              <p className="mt-0.5 text-ui-sm leading-4 text-secondary-text">
                Langkah {currentStep} dari 3
              </p>
            </div>
          </div>

          <IconButton
            type="button"
            label="Tutup formulir"
            variant="ghost"
            size="md"
            onClick={handleClose}
            disabled={loading}
          >
            <CloseIcon className="h-4 w-4" />
          </IconButton>
        </header>

        {/* Step indicator */}
        <div className="shrink-0 border-b border-border-green px-4 py-3 sm:px-5">
          <div className="grid grid-cols-3 gap-2">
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
                    className={`mb-2 h-1 rounded-full transition ${
                      completed || active
                        ? "bg-primary-green"
                        : "bg-border-green"
                    }`}
                  />

                  <div className="flex min-w-0 items-start gap-1.5">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-ui-xs font-semibold ${
                        active || completed
                          ? "bg-primary-green text-white"
                          : "bg-main-bg text-secondary-text"
                      }`}
                    >
                      {completed ? (
                        <CheckIcon className="h-3 w-3" />
                      ) : (
                        step.number
                      )}
                    </span>

                    <span className="min-w-0">
                      <span
                        className={`block wrap-break-word text-ui-sm font-semibold leading-4 ${
                          active ? "text-primary-green" : "text-secondary-text"
                        }`}
                      >
                        {step.title}
                      </span>
                      <span className="mt-0.5 hidden text-ui-xs leading-3.5 text-secondary-text sm:block">
                        {step.description}
                      </span>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Form content */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3 sm:px-5 sm:py-4">
          {/* STEP 1 */}
          <section hidden={currentStep !== 1} className="space-y-3">
            <div className={styles.section}>
              <SectionHeading
                icon={<InfoIcon className="h-4 w-4" />}
                title="Informasi Utama"
                description="Tentukan nama yang menggambarkan kegiatan."
              />

              <label htmlFor="nama" className={styles.label}>
                Nama kegiatan <span className="text-status-danger">*</span>
              </label>
              <input
                id="nama"
                name="nama"
                type="text"
                required
                maxLength={150}
                placeholder="Contoh: Pengajian Rutin"
                value={activity.nama}
                onChange={(event) => updateActivity("nama", event.target.value)}
                disabled={loading}
                aria-invalid={Boolean(getFieldError("nama"))}
                aria-describedby={
                  getFieldError("nama") ? "nama-error" : undefined
                }
                className={styles.input}
              />
              <div id="nama-error">{renderError(getFieldError("nama"))}</div>
            </div>

            <div className={styles.section}>
              <SectionHeading
                icon={<CalendarIcon className="h-4 w-4" />}
                title="Jadwal Kegiatan"
                description="Atur rentang tanggal dan waktu pelaksanaan."
              />

              <div className="grid grid-cols-2 gap-x-2.5 gap-y-3 sm:gap-x-3">
                <div className="min-w-0">
                  <label htmlFor="tanggal_mulai" className={styles.label}>
                    Tanggal mulai <span className="text-status-danger">*</span>
                  </label>
                  <input
                    id="tanggal_mulai"
                    name="tanggal_mulai"
                    type="date"
                    required
                    value={activity.tanggal_mulai}
                    onChange={(event) =>
                      updateActivity("tanggal_mulai", event.target.value)
                    }
                    disabled={loading}
                    aria-invalid={Boolean(getFieldError("tanggal_mulai"))}
                    className={styles.input}
                  />
                  {renderError(getFieldError("tanggal_mulai"))}
                </div>

                <div className="min-w-0">
                  <label htmlFor="tanggal_selesai" className={styles.label}>
                    Tanggal selesai{" "}
                    <span className="text-status-danger">*</span>
                  </label>
                  <input
                    id="tanggal_selesai"
                    name="tanggal_selesai"
                    type="date"
                    required
                    min={activity.tanggal_mulai || undefined}
                    value={activity.tanggal_selesai}
                    onChange={(event) =>
                      updateActivity("tanggal_selesai", event.target.value)
                    }
                    disabled={loading}
                    aria-invalid={Boolean(getFieldError("tanggal_selesai"))}
                    className={styles.input}
                  />
                  {renderError(getFieldError("tanggal_selesai"))}
                </div>

                <div className="min-w-0">
                  <label htmlFor="jam_mulai" className={styles.label}>
                    Jam mulai <span className="text-status-danger">*</span>
                  </label>
                  <input
                    id="jam_mulai"
                    name="jam_mulai"
                    type="time"
                    required
                    value={activity.jam_mulai}
                    onChange={(event) =>
                      updateActivity("jam_mulai", event.target.value)
                    }
                    disabled={loading}
                    aria-invalid={Boolean(getFieldError("jam_mulai"))}
                    className={styles.input}
                  />
                  {renderError(getFieldError("jam_mulai"))}
                </div>

                <div className="min-w-0">
                  <label htmlFor="jam_selesai" className={styles.label}>
                    Jam selesai <span className="text-status-danger">*</span>
                  </label>
                  <input
                    id="jam_selesai"
                    name="jam_selesai"
                    type="time"
                    required
                    value={activity.jam_selesai}
                    onChange={(event) =>
                      updateActivity("jam_selesai", event.target.value)
                    }
                    disabled={loading}
                    aria-invalid={Boolean(getFieldError("jam_selesai"))}
                    className={styles.input}
                  />
                  {renderError(getFieldError("jam_selesai"))}
                </div>
              </div>
            </div>

            <div className={styles.section}>
              <SectionHeading
                icon={<LocationIcon className="h-4 w-4" />}
                title="Lokasi Pelaksanaan"
                description="Masukkan tempat kegiatan akan berlangsung."
              />

              <label htmlFor="lokasi" className={styles.label}>
                Lokasi <span className="text-status-danger">*</span>
              </label>
              <input
                id="lokasi"
                name="lokasi"
                type="text"
                required
                maxLength={200}
                placeholder="Contoh: Balai Desa Pandak"
                value={activity.lokasi}
                onChange={(event) =>
                  updateActivity("lokasi", event.target.value)
                }
                disabled={loading}
                aria-invalid={Boolean(getFieldError("lokasi"))}
                className={styles.input}
              />
              {renderError(getFieldError("lokasi"))}
            </div>
          </section>

          {/* STEP 2 */}
          <section hidden={currentStep !== 2} className="space-y-3">
            <div className={styles.section}>
              <SectionHeading
                icon={<LocationIcon className="h-4 w-4" />}
                title="Sasaran Kegiatan"
                description="Tentukan wilayah dan kriteria peserta kegiatan."
              />

              <div className="space-y-4">
                {/* Asal peserta */}
                <div className="rounded-xl border border-border-green p-3">
                  <div className="mb-2.5">
                    <h4 className={styles.subheading}>
                      Asal Peserta <span className="text-status-danger">*</span>
                    </h4>
                    <p className={`mt-1 ${styles.description}`}>
                      Pilih satu atau kedua kategori peserta kegiatan.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {ASAL_PESERTA_OPTIONS.map((asal) => {
                      const checked = selectedAsalPeserta.includes(asal);

                      return (
                        <ChoiceLabel
                          key={asal}
                          checked={checked}
                          disabled={loading}
                        >
                          <input
                            type="checkbox"
                            value={asal}
                            checked={checked}
                            onChange={() => toggleAsalPeserta(asal)}
                            disabled={loading}
                            className="h-3.5 w-3.5 shrink-0 accent-primary-green"
                          />
                          <span className={styles.optionText}>{asal}</span>
                        </ChoiceLabel>
                      );
                    })}
                  </div>

                  {selectedAsalPeserta.length === 0 && (
                    <p className="mt-2 text-ui-sm text-status-danger">
                      Pilih minimal satu asal peserta.
                    </p>
                  )}
                </div>

                {/* Desa */}
                <div className="rounded-xl border border-border-green p-3">
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <h4 className={styles.subheading}>
                      Desa <span className="text-status-danger">*</span>
                    </h4>

                    {isSuperAdmin && (
                      <span className="text-ui-sm tabular-nums text-secondary-text">
                        {selectedDesa.length} dipilih
                      </span>
                    )}
                  </div>

                  {isSuperAdmin ? (
                    <div className="grid grid-cols-2 gap-2">
                      {DESA_OPTIONS.map((desa) => {
                        const checked = selectedDesa.includes(desa);

                        return (
                          <ChoiceLabel
                            key={desa}
                            checked={checked}
                            disabled={loading}
                          >
                            <input
                              type="checkbox"
                              value={desa}
                              checked={checked}
                              onChange={() => toggleDesa(desa)}
                              disabled={loading}
                              className="h-3.5 w-3.5 shrink-0 accent-primary-green"
                            />
                            <span className={styles.optionText}>{desa}</span>
                          </ChoiceLabel>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-accent-green/30 bg-light-green p-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-primary-green">
                        <LocationIcon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="wrap-break-word text-ui-sm font-semibold text-primary-text">
                          {desaAdmin || "Desa belum ditetapkan"}
                        </p>
                        <p className="mt-0.5 text-ui-sm leading-4 text-secondary-text">
                          Mengikuti wilayah pada profil admin.
                        </p>
                      </div>
                    </div>
                  )}

                  {renderError(fieldErrors.desa)}
                </div>

                {/* Kelompok */}
                <div className="rounded-xl border border-border-green p-3">
                  <div className="mb-2.5">
                    <h4 className={styles.subheading}>Kelompok</h4>
                    <p className={`mt-1 ${styles.description}`}>
                      Pilih semua kelompok atau tentukan kelompok tertentu.
                    </p>
                  </div>

                  {selectedDesa.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border-green px-3 py-5 text-center">
                      <p className="text-ui-sm font-medium text-secondary-text">
                        Pilih desa terlebih dahulu
                      </p>
                      <p className="mt-1 text-ui-sm leading-4 text-secondary-text">
                        Daftar kelompok akan muncul setelah desa dipilih.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <ModeOption
                          checked={groupMode === "all"}
                          disabled={loading}
                          title="Semua kelompok"
                          description="Seluruh kelompok di desa terpilih."
                          onClick={() => changeGroupMode("all")}
                        />
                        <ModeOption
                          checked={groupMode === "specific"}
                          disabled={loading}
                          title="Kelompok tertentu"
                          description="Pilih kelompok sesuai sasaran."
                          onClick={() => changeGroupMode("specific")}
                        />
                      </div>

                      {groupMode === "specific" && (
                        <div className="mt-3 rounded-xl border border-border-green p-3">
                          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-ui-sm font-semibold text-primary-text">
                                Pilih kelompok
                              </p>
                              <p className="mt-0.5 text-ui-sm text-secondary-text">
                                {effectiveKelompok.length} dari{" "}
                                {availableKelompok.length} dipilih
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={toggleAllKelompok}
                              disabled={loading}
                              className={styles.action}
                            >
                              {allKelompokSelected
                                ? "Hapus semua"
                                : "Pilih semua"}
                            </button>
                          </div>

                          <div className="space-y-2.5">
                            {selectedDesa.map((desa) => {
                              const kelompokDesa =
                                KELOMPOK_BY_DESA[
                                  desa as keyof typeof KELOMPOK_BY_DESA
                                ] ?? [];

                              const jumlahTerpilih = kelompokDesa.filter(
                                (item) => effectiveKelompok.includes(item),
                              ).length;

                              return (
                                <div
                                  key={desa}
                                  className="border-t border-border-green pt-3 first:border-0 first:pt-0"
                                >
                                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                                    <h5 className="text-ui-sm font-semibold text-primary-text">
                                      {desa}
                                    </h5>
                                    <span className="text-ui-sm tabular-nums text-secondary-text">
                                      {jumlahTerpilih}/{kelompokDesa.length}
                                    </span>
                                  </div>

                                  <div className="grid grid-cols-2 gap-2">
                                    {kelompokDesa.map((kelompok) => {
                                      const checked =
                                        effectiveKelompok.includes(kelompok);

                                      return (
                                        <ChoiceLabel
                                          key={`${desa}-${kelompok}`}
                                          checked={checked}
                                          disabled={loading}
                                        >
                                          <input
                                            type="checkbox"
                                            value={kelompok}
                                            checked={checked}
                                            onChange={() =>
                                              toggleKelompok(kelompok)
                                            }
                                            disabled={loading}
                                            className="h-3.5 w-3.5 shrink-0 accent-primary-green"
                                          />
                                          <span className={styles.optionText}>
                                            {kelompok}
                                          </span>
                                        </ChoiceLabel>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {groupMode === "all" && (
                        <p className="mt-2.5 rounded-xl bg-main-bg px-3 py-2 text-ui-sm leading-4 text-secondary-text">
                          Berlaku untuk seluruh kelompok di{" "}
                          {selectedDesa.length === 1
                            ? `Desa ${selectedDesa[0]}.`
                            : `${selectedDesa.length} desa terpilih.`}
                        </p>
                      )}
                    </>
                  )}

                  {renderError(fieldErrors.kelompok)}
                </div>

                {/* Kelas */}
                <div className="rounded-xl border border-border-green p-3">
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className={styles.subheading}>Kelas peserta</h4>
                      <p className={`mt-1 ${styles.description}`}>
                        Pilih satu atau beberapa kelas sebagai sasaran kegiatan.
                      </p>
                    </div>
                    <span className="text-ui-sm tabular-nums text-secondary-text">
                      {kelasLabel}
                    </span>
                  </div>

                  <div className="rounded-xl border border-border-green p-3">
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-ui-sm font-semibold text-primary-text">
                        Pilih kelas
                      </p>
                      <button
                        type="button"
                        onClick={toggleAllKelas}
                        disabled={
                          loading ||
                          selectedKelas.length === 0 ||
                          allKelasSelected
                        }
                        className={styles.action}
                      >
                        {selectedKelas.length === 0 || allKelasSelected
                          ? "Semua kelas dipilih"
                          : "Pilih semua kelas"}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {KELAS_OPTIONS.map((kelas) => {
                        const checked = selectedKelasEffective.includes(kelas);
                        const jumlahJenjang =
                          JENJANG_BY_KELAS[kelas]?.length ?? 0;

                        return (
                          <ChoiceLabel
                            key={kelas}
                            checked={checked}
                            disabled={loading}
                          >
                            <input
                              type="checkbox"
                              value={kelas}
                              checked={checked}
                              onChange={() => toggleKelas(kelas)}
                              disabled={loading}
                              className="h-3.5 w-3.5 shrink-0 accent-primary-green"
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block text-ui-sm font-medium text-primary-text">
                                {kelas}
                              </span>
                              <span className="mt-0.5 block text-ui-xs leading-4 text-secondary-text">
                                {jumlahJenjang > 0
                                  ? `${jumlahJenjang} jenjang`
                                  : "Tidak memiliki jenjang"}
                              </span>
                            </span>
                          </ChoiceLabel>
                        );
                      })}
                    </div>
                  </div>

                  {renderError(fieldErrors.kelas)}
                </div>

                {/* Jenjang */}
                <div className="rounded-xl border border-border-green p-3">
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className={styles.subheading}>Jenjang peserta</h4>
                      <p className={`mt-1 ${styles.description}`}>
                        Pilih semua jenjang dari kelas terpilih atau tentukan
                        jenjang tertentu.
                      </p>
                    </div>
                    <span className="text-ui-sm tabular-nums text-secondary-text">
                      {jenjangLabel}
                    </span>
                  </div>

                  {selectedKelasEffective.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border-green px-3 py-5 text-center">
                      <p className="text-ui-sm font-medium text-secondary-text">
                        Pilih kelas terlebih dahulu
                      </p>
                      <p className="mt-1 text-ui-sm leading-4 text-secondary-text">
                        Daftar jenjang akan muncul setelah kelas dipilih.
                      </p>
                    </div>
                  ) : availableJenjang.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border-green px-3 py-5 text-center">
                      <p className="text-ui-sm font-medium text-secondary-text">
                        Kelas yang dipilih tidak memiliki pilihan jenjang.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <ModeOption
                          checked={jenjangMode === "all"}
                          disabled={loading}
                          title="Semua jenjang"
                          description="Seluruh jenjang dari kelas terpilih."
                          onClick={() => changeJenjangMode("all")}
                        />
                        <ModeOption
                          checked={jenjangMode === "specific"}
                          disabled={loading}
                          title="Jenjang tertentu"
                          description="Pilih beberapa jenjang sesuai sasaran."
                          onClick={() => changeJenjangMode("specific")}
                        />
                      </div>

                      {jenjangMode === "specific" && (
                        <div className="mt-3 rounded-xl border border-border-green p-3">
                          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-ui-sm font-semibold text-primary-text">
                                Pilih jenjang
                              </p>
                              <p className="mt-0.5 text-ui-sm text-secondary-text">
                                {effectiveJenjang.length} dari{" "}
                                {availableJenjang.length} dipilih
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={toggleAllJenjang}
                              disabled={loading}
                              className={styles.action}
                            >
                              {allJenjangSelected
                                ? "Hapus semua"
                                : "Pilih semua"}
                            </button>
                          </div>

                          <div className="space-y-2.5">
                            {selectedKelasEffective.map((kelas) => {
                              const jenjangKelas =
                                JENJANG_BY_KELAS[kelas] ?? [];

                              if (jenjangKelas.length === 0) return null;

                              const jumlahTerpilih = jenjangKelas.filter(
                                (jenjang) => effectiveJenjang.includes(jenjang),
                              ).length;

                              const semuaJenjangKelasDipilih =
                                jenjangKelas.every((jenjang) =>
                                  effectiveJenjang.includes(jenjang),
                                );

                              return (
                                <div
                                  key={kelas}
                                  className="border-t border-border-green pt-3 first:border-0 first:pt-0"
                                >
                                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                                    <h5 className="text-ui-sm font-semibold text-primary-text">
                                      {kelas}
                                    </h5>

                                    <div className="flex items-center gap-2">
                                      <span className="text-ui-sm tabular-nums text-secondary-text">
                                        {semuaJenjangKelasDipilih
                                          ? "Semua jenjang"
                                          : `${jumlahTerpilih}/${jenjangKelas.length}`}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          toggleAllJenjangForKelas(kelas)
                                        }
                                        disabled={loading}
                                        className={styles.action}
                                      >
                                        {semuaJenjangKelasDipilih
                                          ? "Batal Semua"
                                          : "Semua Jenjang"}
                                      </button>
                                    </div>
                                  </div>

                                  <div className="mb-2 flex items-center gap-2">
                                    <ChoiceLabel
                                      checked={semuaJenjangKelasDipilih}
                                      disabled={loading}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={semuaJenjangKelasDipilih}
                                        onChange={() =>
                                          toggleAllJenjangForKelas(kelas)
                                        }
                                        disabled={loading}
                                        className="h-3.5 w-3.5 shrink-0 accent-primary-green"
                                      />
                                      <span className="text-ui-sm font-semibold text-primary-text">
                                        Semua Jenjang ({kelas})
                                      </span>
                                    </ChoiceLabel>
                                  </div>

                                  <div className="grid grid-cols-2 gap-2">
                                    {jenjangKelas.map((jenjang) => {
                                      const checked =
                                        effectiveJenjang.includes(jenjang);

                                      return (
                                        <ChoiceLabel
                                          key={`${kelas}-${jenjang}`}
                                          checked={checked}
                                          disabled={loading}
                                        >
                                          <input
                                            type="checkbox"
                                            value={jenjang}
                                            checked={checked}
                                            onChange={() =>
                                              toggleJenjang(jenjang)
                                            }
                                            disabled={loading}
                                            className="h-3.5 w-3.5 shrink-0 accent-primary-green"
                                          />
                                          <span className={styles.optionText}>
                                            {jenjang}
                                          </span>
                                        </ChoiceLabel>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {jenjangMode === "all" && (
                        <p className="mt-2.5 rounded-xl bg-main-bg px-3 py-2 text-ui-sm leading-4 text-secondary-text">
                          Berlaku untuk seluruh jenjang dari kelas yang dipilih.
                        </p>
                      )}
                    </>
                  )}

                  {renderError(jenjangFieldError)}
                </div>

                {/* Jenis kelamin */}
                <div className="rounded-xl border border-border-green p-3">
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className={styles.subheading}>Jenis kelamin</h4>
                      <p className={`mt-1 ${styles.description}`}>
                        Tentukan peserta berdasarkan jenis kelamin.
                      </p>
                    </div>
                    <span className="shrink-0 text-ui-sm text-secondary-text">
                      {jenisKelaminLabel}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                    {(["", ...JENIS_KELAMIN_OPTIONS] as string[]).map(
                      (option) => {
                        const checked = jenisKelamin === option;

                        return (
                          <label
                            key={option || "semua"}
                            className={`flex min-h-9 min-w-0 cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2 transition ${
                              checked ? styles.selected : styles.unselected
                            } ${loading ? "cursor-not-allowed opacity-60" : ""}`}
                          >
                            <input
                              type="radio"
                              value={option}
                              checked={checked}
                              onChange={() => {
                                setJenisKelamin(option);
                                setStepError("");
                              }}
                              disabled={loading}
                              className="h-3.5 w-3.5 shrink-0 accent-primary-green"
                            />
                            <span className="wrap-break-word text-center text-ui-sm font-medium">
                              {option || "Semua"}
                            </span>
                          </label>
                        );
                      },
                    )}
                  </div>

                  {renderError(fieldErrors.jenis_kelamin)}
                </div>
              </div>
            </div>
          </section>

          {/* STEP 3 */}
          <section hidden={currentStep !== 3} className="space-y-3">
            <div className={styles.section}>
              <SectionHeading
                icon={<CheckIcon className="h-4 w-4" />}
                title="Ringkasan & Konfirmasi"
                description="Periksa kembali informasi dan sasaran sebelum menyimpan."
              />
            </div>

            <div className="space-y-2.5">
              {/* Ringkasan kegiatan */}
              <div className="rounded-xl border border-border-green bg-card-bg p-3 shadow-xs sm:p-3.5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h4 className={styles.subheading}>Informasi Kegiatan</h4>
                  <button
                    type="button"
                    onClick={() => goToStep(1)}
                    disabled={loading}
                    className={styles.action}
                  >
                    Ubah
                  </button>
                </div>

                <div className="space-y-2.5">
                  <SummaryValue label="Nama kegiatan">
                    {activity.nama.trim() || "Belum diisi"}
                  </SummaryValue>

                  <div className="grid grid-cols-2 gap-3">
                    <SummaryValue label="Tanggal mulai">
                      {formatDate(activity.tanggal_mulai)}
                    </SummaryValue>
                    <SummaryValue label="Tanggal selesai">
                      {formatDate(activity.tanggal_selesai)}
                    </SummaryValue>
                    <SummaryValue label="Jam mulai">
                      {formatTime(activity.jam_mulai)}
                    </SummaryValue>
                    <SummaryValue label="Jam selesai">
                      {formatTime(activity.jam_selesai)}
                    </SummaryValue>
                  </div>

                  <div className="border-t border-border-green pt-2.5">
                    <SummaryValue label="Lokasi">
                      {activity.lokasi.trim() || "Belum diisi"}
                    </SummaryValue>
                  </div>
                </div>
              </div>

              {/* Ringkasan sasaran */}
              <div className="rounded-xl border border-border-green bg-card-bg p-3 shadow-xs sm:p-3.5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h4 className={styles.subheading}>Sasaran Peserta</h4>
                  <button
                    type="button"
                    onClick={() => goToStep(2)}
                    disabled={loading}
                    className={styles.action}
                  >
                    Ubah
                  </button>
                </div>

                <div className="space-y-2.5">
                  <SummaryValue label="Asal peserta">
                    {asalPesertaLabel}
                  </SummaryValue>

                  <div className="border-t border-border-green pt-2.5">
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-ui-sm font-medium text-primary-text">
                        Desa
                      </p>
                      <span className="text-ui-sm text-secondary-text">
                        {selectedDesa.length} dipilih
                      </span>
                    </div>

                    {selectedDesa.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {selectedDesa.map((desa) => (
                          <span
                            key={desa}
                            className="max-w-full wrap-break-word rounded-md bg-light-green px-2 py-1 text-ui-sm font-medium text-primary-green"
                          >
                            {desa}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-ui-sm text-status-danger">
                        Belum ada desa yang dipilih.
                      </p>
                    )}
                  </div>

                  <div className="border-t border-border-green pt-3">
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-ui-sm font-medium text-primary-text">
                        Kelas dan jenjang peserta
                      </p>
                      <span className="text-ui-sm text-secondary-text">
                        {kelasLabel} · {jenjangLabel}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {selectedKelasForSummary.map((kelas) => {
                        const jenjangKelas = JENJANG_BY_KELAS[kelas] ?? [];

                        const jenjangSummary = jenjangKelas.filter(
                          (jenjang) =>
                            jenjangMode === "all" ||
                            effectiveJenjang.includes(jenjang),
                        );

                        return (
                          <div
                            key={kelas}
                            className="rounded-lg border border-border-green bg-main-bg p-2.5"
                          >
                            <p className="text-ui-sm font-semibold text-primary-text">
                              {kelas}
                            </p>

                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {jenjangSummary.map((jenjang) => (
                                <span
                                  key={`${kelas}-${jenjang}`}
                                  className="max-w-full wrap-break-word rounded-md bg-card-bg px-2 py-1 text-ui-xs font-medium text-primary-green"
                                >
                                  {jenjang}
                                </span>
                              ))}

                              {jenjangSummary.length === 0 && (
                                <p className="text-ui-xs text-secondary-text">
                                  Tidak ada jenjang yang dipilih.
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="border-t border-border-green pt-3">
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-ui-sm font-medium text-primary-text">
                        Kelas peserta
                      </p>
                      <span className="text-ui-sm text-secondary-text">
                        {kelasLabel}
                      </span>
                    </div>

                    {selectedKelasForSummary.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {selectedKelasForSummary.map((kelas) => (
                          <span
                            key={kelas}
                            className="max-w-full wrap-break-word rounded-md bg-main-bg px-2 py-1 text-ui-sm font-medium text-primary-text"
                          >
                            {kelas}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-ui-sm text-secondary-text">
                        Tidak ada kelas yang tersedia.
                      </p>
                    )}
                  </div>

                  <div className="border-t border-border-green pt-3">
                    <SummaryValue label="Jenis kelamin">
                      {jenisKelaminLabel}
                    </SummaryValue>
                  </div>
                </div>
              </div>

              {/* Catatan konfirmasi */}
              <div className="flex items-start gap-2 rounded-xl border border-accent-green/30 bg-light-green px-3 py-2.5">
                <AlertTriangleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary-green" />
                <p className="text-ui-sm leading-4 text-primary-green">
                  Pastikan informasi dan sasaran sudah sesuai. Data hanya
                  dikirim setelah kamu menekan tombol simpan.
                </p>
              </div>
            </div>
          </section>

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
        <footer className="flex shrink-0 flex-col gap-2.5 border-t border-border-green bg-card-bg px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="text-ui-sm leading-4 text-secondary-text">
            {currentStep < 3 ? (
              <>
                <span className="text-status-danger">*</span> Wajib diisi
              </>
            ) : (
              "Periksa ringkasan sebelum konfirmasi."
            )}
          </p>

          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={handleClose}
              disabled={loading}
              className="w-full sm:w-auto"
            >
              Batal
            </Button>

            {currentStep > 1 && (
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => goToStep(currentStep - 1)}
                disabled={loading}
                leftIcon={<ChevronLeftIcon className="h-4 w-4" />}
                className="w-full sm:w-auto"
              >
                Kembali
              </Button>
            )}

            {currentStep < 3 ? (
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={handleNext}
                disabled={loading}
                rightIcon={<ChevronRightIcon className="h-4 w-4" />}
                className="w-full sm:w-auto"
              >
                Lanjut
              </Button>
            ) : (
              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={!canSubmit}
                isLoading={loading}
                leftIcon={
                  !loading ? <CheckIcon className="h-4 w-4" /> : undefined
                }
                className="w-full sm:min-w-36 sm:w-auto"
              >
                {loading
                  ? "Menyimpan..."
                  : mode === "add"
                    ? "Simpan Kegiatan"
                    : "Simpan Perubahan"}
              </Button>
            )}
          </div>
        </footer>
      </form>
    </ModalWrapper>
  );
}
