"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import {
  addMudamudi,
  updateMudamudi,
  deleteMudamudi,
} from "../../backend/mudamudi/actions";

import {
  type Mudamudi,
  type ModalState,
  type FieldErrors,
} from "../../backend/mudamudi/types";

import { validateClient } from "../../backend/mudamudi/validation";
import { useMudamudiFilter } from "./useMudamudiFilter";

import SearchFilterBar from "./SearchFilterBar";
import MudamudiTableView from "./MudamudiTableView";
import MudamudiFormModal from "./MudamudiFormModal";
import DeleteConfirmModal from "./DeleteConfirmModal";
import DetailModal from "./DetailModal";
import ExportModal from "./ExportModal";
import ImportModal from "./ImportModal";
import MudamudiQRModal from "./MudamudiQRModal";
import ReminderModal from "./ReminderModal";

import {
  Button,
  PageContainer,
  PageHeader,
  UploadIcon,
  DownloadIcon,
  ChevronDownIcon,
  QRCodeIcon,
  IconButton,
  PlusIcon,
  Tabs,
} from "../common";

type Props = {
  initialData: Mudamudi[];
  adminDesa: string | null;
};

type ExportMode = "excel" | "qr";
type ImportMode = "umum" | "pondok";
type DataTab = "umum" | "pondok";

function ExcelIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M13 3v7h7M8 13l5 6m0-6-5 6"
      />
    </svg>
  );
}

export default function MudamudiPage({ initialData, adminDesa }: Props) {
  const router = useRouter();

  const exportDropdownRef = useRef<HTMLDivElement>(null);
  const importDropdownRef = useRef<HTMLDivElement>(null);
  const submittingRef = useRef(false);

  const [modal, setModal] = useState<ModalState | null>(null);
  const [detailData, setDetailData] = useState<Mudamudi | null>(null);
  const [qrData, setQrData] = useState<Mudamudi | null>(null);

  // Export
  const [showExportModal, setShowExportModal] = useState(false);
  const [showExportDropdown, setShowExportDropdown] = useState(false);
  const [exportMode, setExportMode] = useState<ExportMode>("excel");

  // Import
  const [showImportModal, setShowImportModal] = useState(false);
  const [showImportDropdown, setShowImportDropdown] = useState(false);
  const [importMode, setImportMode] = useState<ImportMode>("umum");

  // Tab data
  const [activeTab, setActiveTab] = useState<DataTab>("umum");

  // Form
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isSuperAdmin = adminDesa === null;

  // Pengingat jenjang hanya berlaku untuk peserta Umum.
  const missingJenjangCount = initialData.filter(
    (item) => item.asal_peserta === "Umum" && !item.jenjang?.trim(),
  ).length;

  const [showReminder, setShowReminder] = useState(
    () => missingJenjangCount > 0,
  );

  useEffect(() => {
    setShowReminder(missingJenjangCount > 0);
  }, [missingJenjangCount]);

  // Filter data utama.
  const filter = useMudamudiFilter(initialData, adminDesa);

  // Mengganti tab dan membersihkan filter yang tidak relevan.
  function handleTabChange(tab: string) {
    if (tab !== "umum" && tab !== "pondok") return;

    const nextTab = tab as DataTab;

    setActiveTab(nextTab);
    filter.setFilterAsalPeserta([]);

    // Data Pondok tidak menggunakan data lokasi dan jenjang.
    if (nextTab === "pondok") {
      filter.setFilterDesa([]);
      filter.setFilterKelompok([]);
      filter.setFilterJenjang([]);
    }
  }

  // Menutup dropdown ketika klik di luar area dropdown.
  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      const target = event.target as Node;

      if (
        exportDropdownRef.current &&
        !exportDropdownRef.current.contains(target)
      ) {
        setShowExportDropdown(false);
      }

      if (
        importDropdownRef.current &&
        !importDropdownRef.current.contains(target)
      ) {
        setShowImportDropdown(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  // Menutup dropdown dengan tombol Escape.
  useEffect(() => {
    if (!showExportDropdown && !showImportDropdown) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setShowExportDropdown(false);
        setShowImportDropdown(false);
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showExportDropdown, showImportDropdown]);

  function closeModal() {
    if (submittingRef.current) return;

    setModal(null);
    setFieldErrors({});
    setError("");
  }

  function openAddModal() {
    if (submittingRef.current) return;

    setError("");
    setFieldErrors({});
    setModal({ type: "add" });
  }

  function openDetailModal(data: Mudamudi) {
    setError("");
    setFieldErrors({});
    setDetailData(data);
  }

  function closeDetailModal() {
    setDetailData(null);
  }

  function openQRModal(data: Mudamudi) {
    setQrData(data);
  }

  function closeQRModal() {
    setQrData(null);
  }

  function openEditModal(data: Mudamudi) {
    if (submittingRef.current) return;

    setError("");
    setFieldErrors({});
    setModal({ type: "edit", data });
  }

  function openDeleteModal(data: Mudamudi) {
    if (submittingRef.current) return;

    setError("");
    setFieldErrors({});
    setModal({ type: "delete", data });
  }

  // Membuka modal Export sesuai jenis ekspor.
  function openExportModal(mode: ExportMode) {
    setExportMode(mode);
    setShowExportDropdown(false);
    setShowExportModal(true);
  }

  // Membuka modal Import sesuai asal peserta.
  function openImportModal(mode: ImportMode) {
    // Admin Desa hanya boleh mengakses Import Generus.
    if (mode === "pondok" && !isSuperAdmin) return;

    setImportMode(mode);
    setShowImportDropdown(false);
    setShowImportModal(true);
  }

  function getValidatedFormData(form: HTMLFormElement) {
    const formData = new FormData(form);

    const nama = String(formData.get("nama") ?? "");
    const desa = String(formData.get("desa") ?? "");
    const kelas = String(formData.get("kelas") ?? "");
    const kelompok = String(formData.get("kelompok") ?? "");
    const jenisKelamin = String(formData.get("jenis_kelamin") ?? "");
    const tahunLahir = String(formData.get("tahun_lahir") ?? "");
    const asalPeserta = String(formData.get("asal_peserta") ?? "Umum");

    const errors = validateClient(
      nama,
      desa,
      kelas,
      kelompok,
      jenisKelamin,
      tahunLahir,
      asalPeserta,
    );

    setFieldErrors(errors);

    return {
      formData,
      isValid: Object.keys(errors).length === 0,
    };
  }

  async function handleAddSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (submittingRef.current) return;

    const { formData, isValid } = getValidatedFormData(e.currentTarget);

    if (!isValid) return;

    submittingRef.current = true;
    setIsSubmitting(true);
    setError("");

    try {
      const result = await addMudamudi(formData);

      if (result?.error) {
        setError(result.error);
        return;
      }

      setModal(null);
      setFieldErrors({});
      router.refresh();
    } catch (submitError) {
      console.error("handleAddSubmit error:", submitError);
      setError("Terjadi kesalahan saat menambahkan data Muda-Mudi.");
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  async function handleEditSubmit(e: FormEvent<HTMLFormElement>, id: number) {
    e.preventDefault();

    if (submittingRef.current) return;

    const { formData, isValid } = getValidatedFormData(e.currentTarget);

    if (!isValid) return;

    submittingRef.current = true;
    setIsSubmitting(true);
    setError("");

    try {
      const result = await updateMudamudi(id, formData);

      if (result?.error) {
        setError(result.error);
        return;
      }

      setModal(null);
      setFieldErrors({});
      router.refresh();
    } catch (submitError) {
      console.error("handleEditSubmit error:", submitError);
      setError("Terjadi kesalahan saat memperbarui data Muda-Mudi.");
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  async function handleDelete(id: number) {
    if (submittingRef.current) return;

    submittingRef.current = true;
    setIsSubmitting(true);
    setError("");

    try {
      const result = await deleteMudamudi(id);

      if (result?.error) {
        setError(result.error);
        return;
      }

      setModal(null);
      setFieldErrors({});
      router.refresh();
    } catch (submitError) {
      console.error("handleDelete error:", submitError);
      setError("Terjadi kesalahan saat menghapus data Muda-Mudi.");
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  function handleImportSuccess() {
    router.refresh();
  }

  // Membuat isi tab berdasarkan asal peserta.
  function renderDataPanel(tab: DataTab) {
    const asalPeserta = tab === "umum" ? "Umum" : "Pondok";

    const tabData = filter.displayedData.filter(
      (item) => item.asal_peserta === asalPeserta,
    );

    const tabTotalCount = initialData.filter(
      (item) => item.asal_peserta === asalPeserta,
    ).length;

    return (
      <section className="min-w-0">
        <SearchFilterBar
          search={filter.search}
          setSearch={filter.setSearch}
          filterDesa={filter.filterDesa}
          setFilterDesa={filter.setFilterDesa}
          filterJenjang={filter.filterJenjang}
          setFilterJenjang={filter.setFilterJenjang}
          filterKelas={filter.filterKelas}
          setFilterKelas={filter.setFilterKelas}
          filterKelompok={filter.filterKelompok}
          setFilterKelompok={filter.setFilterKelompok}
          filterJenisKelamin={filter.filterJenisKelamin}
          setFilterJenisKelamin={filter.setFilterJenisKelamin}
          filterAsalPeserta={filter.filterAsalPeserta}
          setFilterAsalPeserta={filter.setFilterAsalPeserta}
          sortConfig={filter.sortConfig}
          setSortConfig={filter.setSortConfig}
          hasActiveFilters={filter.hasActiveFilters}
          onReset={filter.resetAll}
          adminDesa={adminDesa}
        />

        <MudamudiTableView
          data={tabData}
          totalCount={tabTotalCount}
          sortIndicator={filter.sortIndicator}
          toggleSort={filter.toggleSort}
          filterKey={`${filter.filterKey}|${tab}`}
          variant={tab}
          onDetail={openDetailModal}
          onEdit={openEditModal}
          onDelete={openDeleteModal}
          onShowQR={openQRModal}
        />
      </section>
    );
  }

  return (
    <PageContainer className="gap-4 py-5">
      <PageHeader
        eyebrow="GENERUS"
        title={
          adminDesa ? `Data Generus Desa ${adminDesa}` : "Data Generus & Pondok"
        }
        description={
          adminDesa
            ? "Kelola data anggota Generus untuk kebutuhan administrasi dan presensi."
            : "Kelola data anggota Generus dan peserta Pondok untuk kebutuhan administrasi dan presensi."
        }
        className="shrink-0"
        actions={
          <>
            <div ref={importDropdownRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowImportDropdown((current) => !current);
                  setShowExportDropdown(false);
                }}
                aria-label="Import data"
                aria-expanded={showImportDropdown}
                aria-haspopup="menu"
                title="Import data"
                className={[
                  "inline-flex h-9 min-w-9 shrink-0 items-center justify-center",
                  "gap-2 rounded-xl border border-border-green bg-white",
                  "px-2.5 text-primary-text shadow-xs transition-colors",
                  "hover:border-accent-green/50 hover:bg-main-bg",
                  "active:bg-light-green",
                  "md:min-w-26 md:px-3.5",
                ].join(" ")}
              >
                <UploadIcon className="h-4 w-4" />

                <span className="hidden text-ui-lg font-medium md:inline">
                  Import
                </span>

                <ChevronDownIcon
                  className={`hidden h-3.5 w-3.5 transition-transform duration-200 md:block ${
                    showImportDropdown ? "rotate-180" : ""
                  }`}
                />
              </button>

              {showImportDropdown && (
                <div
                  role="menu"
                  aria-label="Pilihan impor"
                  className={[
                    "absolute right-0 z-50 mt-2 w-56 overflow-hidden",
                    "rounded-xl border border-border-green bg-white p-1.5",
                    "shadow-lg",
                  ].join(" ")}
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => openImportModal("umum")}
                    className={[
                      "flex w-full items-center gap-3 rounded-lg px-3 py-2.5",
                      "text-left transition-colors hover:bg-main-bg",
                      "focus-visible:outline-none focus-visible:ring-2",
                      "focus-visible:ring-accent-green/50",
                    ].join(" ")}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border-green bg-light-green text-primary-green">
                      <ExcelIcon />
                    </span>

                    <span className="min-w-0">
                      <span className="block text-ui-lg font-semibold text-primary-text">
                        Import Generus
                      </span>

                      <span className="mt-0.5 block text-ui-sm text-secondary-text">
                        Impor data Generus Umum
                      </span>
                    </span>
                  </button>

                  {isSuperAdmin && (
                    <>
                      <div className="my-1 border-t border-border-green" />

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => openImportModal("pondok")}
                        className={[
                          "flex w-full items-center gap-3 rounded-lg px-3 py-2.5",
                          "text-left transition-colors hover:bg-main-bg",
                          "focus-visible:outline-none focus-visible:ring-2",
                          "focus-visible:ring-accent-green/50",
                        ].join(" ")}
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border-green bg-light-green text-primary-green">
                          <ExcelIcon />
                        </span>

                        <span className="min-w-0">
                          <span className="block text-ui-lg font-semibold text-primary-text">
                            Import Pondok
                          </span>

                          <span className="mt-0.5 block text-ui-sm text-secondary-text">
                            Impor data peserta Pondok
                          </span>
                        </span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            <div ref={exportDropdownRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowExportDropdown((current) => !current);
                  setShowImportDropdown(false);
                }}
                aria-label="Export data"
                aria-expanded={showExportDropdown}
                aria-haspopup="menu"
                title="Export data"
                className={[
                  "inline-flex h-9 min-w-9 shrink-0 items-center justify-center",
                  "gap-2 rounded-xl border border-border-green bg-white",
                  "px-2.5 text-primary-text shadow-xs transition-colors",
                  "hover:border-accent-green/50 hover:bg-main-bg",
                  "active:bg-light-green",
                  "md:min-w-26 md:px-3.5",
                ].join(" ")}
              >
                <DownloadIcon className="h-4 w-4" />

                <span className="hidden text-ui-lg font-medium md:inline">
                  Export
                </span>

                <ChevronDownIcon
                  className={`hidden h-3.5 w-3.5 transition-transform duration-200 md:block ${
                    showExportDropdown ? "rotate-180" : ""
                  }`}
                />
              </button>

              {showExportDropdown && (
                <div
                  role="menu"
                  aria-label="Pilihan ekspor"
                  className={[
                    "absolute right-0 z-50 mt-2 w-56 overflow-hidden",
                    "rounded-xl border border-border-green bg-white p-1.5",
                    "shadow-lg",
                  ].join(" ")}
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => openExportModal("excel")}
                    className={[
                      "flex w-full items-center gap-3 rounded-lg px-3 py-2.5",
                      "text-left transition-colors hover:bg-main-bg",
                      "focus-visible:outline-none focus-visible:ring-2",
                      "focus-visible:ring-accent-green/50",
                    ].join(" ")}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border-green bg-light-green text-primary-green">
                      <ExcelIcon />
                    </span>

                    <span className="min-w-0">
                      <span className="block text-ui-lg font-semibold text-primary-text">
                        Export Data Excel
                      </span>

                      <span className="mt-0.5 block text-ui-sm text-secondary-text">
                        Unduh database dalam format XLSX
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => openExportModal("qr")}
                    className={[
                      "flex w-full items-center gap-3 rounded-lg px-3 py-2.5",
                      "text-left transition-colors hover:bg-main-bg",
                      "focus-visible:outline-none focus-visible:ring-2",
                      "focus-visible:ring-accent-green/50",
                    ].join(" ")}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border-green bg-light-green text-primary-green">
                      <QRCodeIcon className="h-4 w-4" />
                    </span>

                    <span className="min-w-0">
                      <span className="block text-ui-lg font-semibold text-primary-text">
                        Export/Download QR
                      </span>

                      <span className="mt-0.5 block text-ui-sm text-secondary-text">
                        Unduh kartu QR dalam satu file ZIP
                      </span>
                    </span>
                  </button>
                </div>
              )}
            </div>

            <div className="shrink-0">
              <div className="md:hidden">
                <IconButton
                  onClick={openAddModal}
                  label="Tambah Generus"
                  variant="primary"
                  size="lg"
                  className="border-primary-green! bg-primary-green! text-white! hover:bg-hover-green!"
                >
                  <PlusIcon className="h-4 w-4" />
                </IconButton>
              </div>

              <div className="hidden md:block">
                <Button
                  onClick={openAddModal}
                  leftIcon={<PlusIcon className="h-4 w-4" />}
                >
                  Tambah Generus
                </Button>
              </div>
            </div>
          </>
        }
      />

      {/* Tab Generus dan Pondok */}
      {isSuperAdmin ? (
        <Tabs
          selectedKey={activeTab}
          onChange={handleTabChange}
          items={[
            {
              key: "umum",
              label: "Generus",
              panel: renderDataPanel("umum"),
            },
            {
              key: "pondok",
              label: "Pondok",
              panel: renderDataPanel("pondok"),
            },
          ]}
        />
      ) : (
        renderDataPanel("umum")
      )}

      {/* Pengingat jenjang khusus peserta Umum */}
      {showReminder && missingJenjangCount > 0 && (
        <ReminderModal
          title="Pembaruan Data Jenjang"
          description="Terdapat data Generus yang belum memiliki jenjang pendidikan. Silakan lengkapi data jenjang setiap Generus agar informasi anggota tetap sesuai dan dapat digunakan dalam pengelolaan data."
          count={missingJenjangCount}
          countLabel="Generus belum memiliki data jenjang."
          note="Pengingat ini akan muncul kembali saat menu Generus dibuka selama masih terdapat data jenjang yang belum dilengkapi."
          buttonLabel="Mengerti"
          onClose={() => setShowReminder(false)}
        />
      )}

      {/* Detail */}
      {detailData && (
        <DetailModal data={detailData} onClose={closeDetailModal} />
      )}

      {/* QR */}
      {qrData && <MudamudiQRModal data={qrData} onClose={closeQRModal} />}

      {/* Tambah */}
      {modal?.type === "add" && (
        <MudamudiFormModal
          mode="add"
          defaultAsalPeserta={activeTab === "pondok" ? "Pondok" : "Umum"}
          adminDesa={adminDesa}
          fieldErrors={fieldErrors}
          error={error}
          isSubmitting={isSubmitting}
          onSubmit={handleAddSubmit}
          onClose={closeModal}
        />
      )}

      {/* Edit */}
      {modal?.type === "edit" && (
        <MudamudiFormModal
          mode="edit"
          initialData={modal.data}
          adminDesa={adminDesa}
          fieldErrors={fieldErrors}
          error={error}
          isSubmitting={isSubmitting}
          onSubmit={(e: FormEvent<HTMLFormElement>) =>
            handleEditSubmit(e, modal.data.id)
          }
          onClose={closeModal}
        />
      )}

      {/* Hapus */}
      {modal?.type === "delete" && (
        <DeleteConfirmModal
          data={modal.data}
          error={error}
          onConfirm={() => handleDelete(modal.data.id)}
          onClose={closeModal}
        />
      )}

      {/* Export */}
      {showExportModal && (
        <ExportModal
          allData={initialData}
          adminDesa={adminDesa}
          initialMode={exportMode}
          onClose={() => setShowExportModal(false)}
        />
      )}

      {/* Import */}
      {showImportModal && (
        <ImportModal
          initialMode={importMode}
          adminDesa={adminDesa}
          onClose={() => setShowImportModal(false)}
          onSuccess={handleImportSuccess}
        />
      )}
    </PageContainer>
  );
}
