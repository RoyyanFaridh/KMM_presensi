"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";

import {
  addKegiatan,
  deleteKegiatan,
  updateKegiatan,
  getKegiatan,
  getKegiatanById,
  getKegiatanFormContext,
} from "../../backend/kegiatan/actions";

import { getMudamudi } from "../../backend/mudamudi/actions";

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
} from "../common";

import type { PanitiaOption } from "./form/ComitteeStep";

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
  const [availablePanitia, setAvailablePanitia] = useState<PanitiaOption[]>([]);
  const [contextError, setContextError] = useState("");

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [sortConfig, setSortConfig] = useState<SortConfig>(null);

  // Waktu yang digunakan bersama oleh filter dan tabel.
  const [now, setNow] = useState(() => Date.now());

  /**
   * Perbarui waktu setiap 15 detik.
   * Diperlukan agar filter status otomatis mengikuti
   * perubahan status kegiatan.
   */
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 15000);

    return () => window.clearInterval(interval);
  }, []);

  /**
   * Memuat konteks formulir dan anggota yang tersedia
   * untuk dipilih sebagai panitia kegiatan.
   */
  useEffect(() => {
    let active = true;

    async function loadContext() {
      try {
        const [context, mudamudiResult] = await Promise.all([
          getKegiatanFormContext(),
          getMudamudi(),
        ]);

        if (mudamudiResult.error) {
          throw new Error(mudamudiResult.error);
        }

        if (!active) return;

        setFormContext(context);
        setAvailablePanitia((mudamudiResult.data ?? []) as PanitiaOption[]);
        setContextError("");
      } catch (err) {
        if (!active) return;

        setContextError(
          err instanceof Error
            ? err.message
            : "Gagal memuat data formulir kegiatan.",
        );
      }
    }

    void loadContext();

    return () => {
      active = false;
    };
  }, []);

  /**
   * Pencarian, filter status, dan sorting.
   */
  const filteredData = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    const result = data.filter((item) => {
      const matchesSearch =
        !keyword ||
        item.nama.toLowerCase().includes(keyword) ||
        (item.lokasi ?? "").toLowerCase().includes(keyword);

      const itemStatus = getKegiatanStatus(
        item.tanggal_mulai,
        item.tanggal_selesai,
        item.jam_mulai,
        item.jam_selesai,
        now,
      );

      const matchesStatus = !filterStatus || itemStatus === filterStatus;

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
  }, [data, search, filterStatus, sortConfig, now]);

  const hasActiveFilters =
    Boolean(search.trim()) || Boolean(filterStatus) || Boolean(sortConfig);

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
        return {
          key,
          direction: "asc",
        };
      }

      if (current.direction === "asc") {
        return {
          key,
          direction: "desc",
        };
      }

      return null;
    });
  }

  function openAdd() {
    if (loading || !formContext) return;

    clearMessages();
    setModal({ type: "add" });
  }

  async function openEdit(kegiatan: Kegiatan) {
    if (loading || !formContext) return;

    clearMessages();
    setLoading(true);

    try {
      const detail = await getKegiatanById(kegiatan.id);

      setData((current) =>
        current.map((item) => (item.id === detail.id ? detail : item)),
      );

      setModal({
        type: "edit",
        data: detail,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengambil detail kegiatan.",
      );
    } finally {
      setLoading(false);
    }
  }

  function openDelete(kegiatan: Kegiatan) {
    if (loading) return;

    clearMessages();
    setModal({
      type: "delete",
      data: kegiatan,
    });
  }

  function handleScanQR(kegiatan: Kegiatan) {
    if (loading) return;

    window.location.href = `/admin/presensi/scan/${kegiatan.id}`;
  }

  /**
   * Menyimpan kegiatan baru atau perubahan kegiatan.
   */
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

      // Ambil ulang daftar kegiatan setelah penyimpanan.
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

  /**
   * Menghapus kegiatan.
   */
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
        <PageHeader
          eyebrow="KEGIATAN"
          title="Data Kegiatan"
          description="Kelola kegiatan yang digunakan untuk presensi."
          className="shrink-0"
          actions={
            <>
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

        <section className="min-w-0">
          {contextError && (
            <p role="alert" className="mb-3 text-ui-base text-status-danger">
              {contextError}
            </p>
          )}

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

      {/* Form tambah dan edit kegiatan */}
      {formContext && (modal?.type === "add" || modal?.type === "edit") && (
        <KegiatanFormModal
          key={modal.type === "edit" ? `edit-${modal.data.id}` : "add"}
          mode={modal.type}
          initialData={modal.type === "edit" ? modal.data : undefined}
          initialPanitia={
            modal.type === "edit" ? (modal.data.panitia ?? []) : []
          }
          desaAdmin={formContext.desaAdmin}
          isSuperAdmin={formContext.isSuperAdmin}
          anggotaPanitia={availablePanitia}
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

      {/* Konfirmasi hapus kegiatan */}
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
