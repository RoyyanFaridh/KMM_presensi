"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";

import {
  addKegiatan,
  deleteKegiatan,
  updateKegiatan,
  getKegiatan,
  getKegiatanFormContext,
} from "../../backend/kegiatan/actions";

import { getKegiatanStatus } from "../../backend/kegiatan/format";

import type {
  FieldErrors,
  Kegiatan,
  ModalState,
  SortConfig,
  SortKey,
} from "../../backend/kegiatan/types";

import DeleteConfirmModal from "./DeleteConfirmModal";
import KegiatanFormModal from "./KegiatanFormModal";
import KegiatanTableView from "./KegiatanTableView";
import SearchFilterBar from "./SearchFilterBar";

import {
  Button,
  IconButton,
  PageContainer,
  PageHeader,
  PlusIcon,
  ResultCount,
} from "../common";

type FormContext = {
  desaAdmin: string | null;
  isSuperAdmin: boolean;
};

type Props = {
  initialData: Kegiatan[];
};

export default function KegiatanTable({ initialData }: Props) {
  const router = useRouter();

  const [data, setData] = useState<Kegiatan[]>(initialData);
  const [modal, setModal] = useState<ModalState>(null);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const [formContext, setFormContext] = useState<FormContext | null>(null);
  const [contextError, setContextError] = useState("");
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [sortConfig, setSortConfig] = useState<SortConfig>(null);

  // Memuat konteks kewenangan admin.
  useEffect(() => {
    let active = true;

    async function loadContext() {
      try {
        const context = await getKegiatanFormContext();

        if (active) {
          setFormContext(context);
          setContextError("");
        }
      } catch (err) {
        if (active) {
          setContextError(
            err instanceof Error
              ? err.message
              : "Gagal memuat kewenangan admin.",
          );
        }
      }
    }

    void loadContext();

    return () => {
      active = false;
    };
  }, []);

  // Pencarian, filter status, dan sorting.
  const filteredData = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    const result = data.filter((item) => {
      const matchesSearch =
        !keyword ||
        item.nama.toLowerCase().includes(keyword) ||
        (item.lokasi ?? "").toLowerCase().includes(keyword);

      const matchesStatus =
        !filterStatus ||
        getKegiatanStatus(
          item.tanggal_mulai,
          item.tanggal_selesai,
          item.jam_mulai,
          item.jam_selesai,
        ) === filterStatus;

      return matchesSearch && matchesStatus;
    });

    if (sortConfig) {
      result.sort((a, b) => {
        const comparison = String(a[sortConfig.key] ?? "").localeCompare(
          String(b[sortConfig.key] ?? ""),
          "id",
          { numeric: true },
        );

        return sortConfig.direction === "asc" ? comparison : -comparison;
      });
    }

    return result;
  }, [data, search, filterStatus, sortConfig]);

  const hasActiveFilters =
    Boolean(search.trim()) || Boolean(filterStatus) || Boolean(sortConfig);

  // Helpers.
  function clearMessages() {
    setError("");
    setFieldErrors({});
  }

  function handleReset() {
    setSearch("");
    setFilterStatus("");
    setSortConfig(null);
  }

  function handleSort(key: SortKey) {
    if (loading) return;

    setSortConfig((current) => {
      if (!current || current.key !== key) {
        return { key, direction: "asc" };
      }

      if (current.direction === "asc") {
        return { key, direction: "desc" };
      }

      return null;
    });
  }

  // Modal handlers.
  function openAdd() {
    if (loading || !formContext) return;

    clearMessages();
    setModal({ type: "add" });
  }

  function openEdit(kegiatan: Kegiatan) {
    if (loading || !formContext) return;

    clearMessages();
    setModal({ type: "edit", data: kegiatan });
  }

  function openDelete(kegiatan: Kegiatan) {
    if (loading) return;

    clearMessages();
    setModal({ type: "delete", data: kegiatan });
  }

  function handleScanQR(kegiatan: Kegiatan) {
    if (loading) return;

    window.location.href = `/admin/presensi/scan/${kegiatan.id}`;
  }

  // Submit form tambah/edit.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    const currentModal = modal;

    if (
      !currentModal ||
      (currentModal.type !== "add" && currentModal.type !== "edit")
    ) {
      setError("Form kegiatan tidak valid. Silakan buka kembali modal.");
      return;
    }

    const formData = new FormData(event.currentTarget);

    setLoading(true);
    clearMessages();

    try {
      const result =
        currentModal.type === "edit"
          ? await updateKegiatan(currentModal.data.id, formData)
          : await addKegiatan(formData);

      if (result?.error) {
        setError(result.error);
        return;
      }

      if (!result?.success) {
        setError("Penyimpanan belum berhasil. Silakan coba lagi.");
        return;
      }

      try {
        const refreshedData = (await getKegiatan()) as Kegiatan[];
        setData(refreshedData);
      } catch (refreshError) {
        console.error(
          "Kegiatan tersimpan, tetapi daftar gagal dimuat ulang:",
          refreshError,
        );
      }

      setModal(null);
      clearMessages();
      router.refresh();
    } catch (submitError) {
      console.error("Gagal menyimpan kegiatan:", submitError);

      setError(
        submitError instanceof Error
          ? submitError.message
          : "Terjadi kesalahan saat menyimpan kegiatan.",
      );
    } finally {
      setLoading(false);
    }
  }

  // Hapus kegiatan.
  async function handleDelete() {
    if (modal?.type !== "delete" || loading) return;

    const kegiatanId = modal.data.id;

    setLoading(true);
    setError("");

    try {
      const result = await deleteKegiatan(kegiatanId);

      if (result?.error) {
        setError(result.error);
        return;
      }

      if (!result?.success) {
        setError("Kegiatan belum berhasil dihapus. Silakan coba lagi.");
        return;
      }

      setData((current) => current.filter((item) => item.id !== kegiatanId));

      setModal(null);
      clearMessages();
      router.refresh();
    } catch (deleteError) {
      console.error("Gagal menghapus kegiatan:", deleteError);

      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Terjadi kesalahan saat menghapus kegiatan.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageContainer className="sikema-ui-match gap-4 py-5">
        {/* Header halaman */}
        <PageHeader
          eyebrow="KEGIATAN"
          title="Data Kegiatan"
          description="Kelola kegiatan yang digunakan untuk presensi."
          className="shrink-0"
          actions={
            <>
              {/* Mobile: tombol ikon saja */}
              <div className="md:hidden">
                <IconButton
                  type="button"
                  onClick={openAdd}
                  label="Tambah Kegiatan"
                  variant="primary"
                  size="lg"
                  disabled={loading || !formContext}
                  className="border-primary-green! bg-primary-green! text-white! hover:bg-hover-green!"
                >
                  <PlusIcon className="h-4 w-4" />
                </IconButton>
              </div>

              {/* Desktop: tombol ikon dan teks */}
              <div className="hidden md:block">
                <Button
                  type="button"
                  onClick={openAdd}
                  disabled={loading || !formContext}
                  size="md"
                  leftIcon={<PlusIcon className="h-4 w-4" />}
                >
                  Tambah Kegiatan
                </Button>
              </div>
            </>
          }
        />

        {/* Konten utama */}
        <section className="min-w-0">
          {contextError && (
            <p role="alert" className="mb-3 text-ui-base text-status-danger">
              {contextError}
            </p>
          )}

          {/* Pencarian dan filter */}
          <SearchFilterBar
            search={search}
            setSearch={setSearch}
            filterStatus={filterStatus}
            setFilterStatus={setFilterStatus}
            hasActiveFilters={hasActiveFilters}
            sortConfig={sortConfig}
            setSortConfig={setSortConfig}
            onReset={handleReset}
          />

          {/* Tabel dan daftar kegiatan */}
          <KegiatanTableView
            data={filteredData}
            sort={sortConfig}
            onSort={handleSort}
            onEdit={openEdit}
            onDelete={openDelete}
            onScanQR={handleScanQR}
          />
        </section>
      </PageContainer>

      {/* Modal tambah/edit kegiatan */}
      {formContext && (modal?.type === "add" || modal?.type === "edit") && (
        <KegiatanFormModal
          key={modal.type === "edit" ? `edit-${modal.data.id}` : "add"}
          mode={modal.type}
          initialData={modal.type === "edit" ? modal.data : undefined}
          desaAdmin={formContext.desaAdmin}
          isSuperAdmin={formContext.isSuperAdmin}
          fieldErrors={fieldErrors}
          error={error}
          loading={loading}
          onSubmit={handleSubmit}
          onClose={() => {
            if (!loading) {
              setModal(null);
              clearMessages();
            }
          }}
        />
      )}

      {/* Modal konfirmasi hapus */}
      {modal?.type === "delete" && (
        <DeleteConfirmModal
          data={modal.data}
          error={error}
          onConfirm={handleDelete}
          onClose={() => {
            if (!loading) {
              setModal(null);
              clearMessages();
            }
          }}
        />
      )}
    </>
  );
}
