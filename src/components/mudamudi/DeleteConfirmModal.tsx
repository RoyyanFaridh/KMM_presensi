"use client";

import type { Mudamudi } from "../../backend/mudamudi/types";
import {
  ModalWrapper,
  Button,
  IconButton,
  CloseIcon,
  DeleteIcon,
  AlertTriangleIcon,
  AlertCircleIcon,
} from "../common";

type Props = {
  data: Mudamudi;
  error: string;
  onConfirm: () => void;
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
      ariaLabel={`Konfirmasi hapus Generus ${data.nama}`}
      size="sm"
    >
      <div className="flex max-h-[90dvh] min-h-0 w-full flex-col overflow-hidden bg-white">
        {/* Header */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border-green px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-status-danger-bg text-status-danger">
              <DeleteIcon className="h-4 w-4" />
            </div>

            <div className="min-w-0">
              <h2 className="text-ui-lg font-semibold leading-5 text-primary-text">
                Hapus Data Generus
              </h2>
              <p className="mt-0.5 text-ui-sm leading-4 text-secondary-text">
                Konfirmasi penghapusan anggota
              </p>
            </div>
          </div>

          <IconButton
            type="button"
            label="Tutup"
            variant="ghost"
            size="sm"
            onClick={onClose}
          >
            <CloseIcon className="h-4 w-4" />
          </IconButton>
        </header>

        {/* Content */}
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-5 sm:px-5">
          <p className="text-ui-base leading-relaxed text-secondary-text">
            Apakah Anda yakin ingin menghapus data Generus atas nama{" "}
            <span className="font-semibold text-primary-text">{data.nama}</span>
            ?
          </p>

          <div className="flex items-start gap-2.5 rounded-xl border border-status-warning/20 bg-status-warning-bg px-3 py-2.5">
            <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-status-warning" />
            <p className="text-ui-sm leading-relaxed text-amber-800">
              Tindakan ini permanen dan akan menghapus data anggota beserta
              riwayat presensi terkait. Tindakan ini tidak dapat dibatalkan.
            </p>
          </div>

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
        </div>

        {/* Footer */}
        <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-border-green bg-main-bg px-4 py-3 sm:px-5">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Batal
          </Button>

          <Button
            type="button"
            variant="danger"
            size="md"
            onClick={onConfirm}
            leftIcon={<DeleteIcon className="h-3.5 w-3.5" />}
          >
            Hapus Data
          </Button>
        </footer>
      </div>
    </ModalWrapper>
  );
}
