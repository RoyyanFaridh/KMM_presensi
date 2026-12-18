"use client";

import type { Kegiatan } from "../../backend/kegiatan/types";

import {
  ModalWrapper,
  Button,
  IconButton,
  DeleteIcon,
  CloseIcon,
  AlertTriangleIcon,
  AlertCircleIcon,
} from "../common";

type Props = {
  data: Kegiatan;
  error: string;
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
};

export default function DeleteConfirmModal({
  data,
  error,
  onConfirm,
  onClose,
}: Props) {
  return (
    <ModalWrapper
      onClose={onClose}
      ariaLabel={`Konfirmasi hapus kegiatan ${data.nama}`}
      size="sm"
    >
      <div className="flex max-h-[90dvh] min-h-0 w-full flex-col overflow-hidden bg-white">
        {/* Header */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border-green px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-status-danger-bg text-status-danger">
              <DeleteIcon className="h-4 w-4" />
            </div>

            <div className="min-w-0">
              <h2 className="text-ui-lg font-semibold leading-5 text-primary-text">
                Hapus Kegiatan
              </h2>

              <p className="mt-0.5 text-ui-sm leading-4 text-secondary-text">
                Konfirmasi penghapusan kegiatan
              </p>
            </div>
          </div>

          <IconButton
            type="button"
            onClick={onClose}
            label="Tutup"
            variant="ghost"
            size="sm"
          >
            <CloseIcon className="h-4 w-4" />
          </IconButton>
        </header>

        {/* Content */}
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-5 sm:px-5">
          <p className="text-ui-base leading-relaxed text-secondary-text">
            Apakah Anda yakin ingin menghapus data kegiatan{" "}
            <span className="font-semibold text-primary-text">{data.nama}</span>
            ?
          </p>

          <div className="flex items-start gap-2.5 rounded-lg border border-status-warning bg-status-warning-bg p-3">
            <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-status-warning" />

            <p className="text-ui-sm leading-relaxed text-primary-text">
              Tindakan ini permanen dan akan menghapus data kegiatan beserta
              catatan presensi terkait. Tindakan ini tidak dapat dibatalkan.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-status-danger/20 bg-status-danger-bg px-3 py-2.5 text-ui-base leading-4 text-status-danger"
            >
              <AlertCircleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-border-green bg-main-bg/60 px-4 py-3 sm:px-5">
          <Button type="button" variant="secondary" size="md" onClick={onClose}>
            Batal
          </Button>

          <Button
            type="button"
            variant="danger"
            size="md"
            onClick={onConfirm}
            leftIcon={<DeleteIcon className="h-3.5 w-3.5" />}
          >
            Hapus Kegiatan
          </Button>
        </footer>
      </div>
    </ModalWrapper>
  );
}
