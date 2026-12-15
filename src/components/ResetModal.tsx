import React from 'react';
import { Trash2 } from 'lucide-react';

interface ResetModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ResetModal: React.FC<ResetModalProps> = React.memo(
  ({ open, onCancel, onConfirm }) => {
    if (!open) return null;

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-modal-title"
        className="no-print fixed inset-0 z-50 bg-[#1B0309]/70 backdrop-blur-xs flex items-center justify-center p-4"
      >
        <div className="bg-[#FFFDF9] dark:bg-[#290810] rounded-2xl max-w-sm w-full p-6 shadow-xl border border-amber-300/75 dark:border-amber-500/25 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/70 text-[#8E182E] dark:text-rose-400 flex items-center justify-center border border-rose-200/70 dark:border-rose-800/60">
            <Trash2 className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h4
              id="reset-modal-title"
              className="text-base font-bold text-[#4A0B17] dark:text-amber-50"
            >
              Reset Semua Rencana Wisata?
            </h4>
            <p className="text-sm text-stone-600 dark:text-amber-100/75 mt-1">
              Semua info paket, rute, jadwal perjalanan, rincian biaya, dan daftar rombongan yang sedang diisi akan dikosongkan menjadi Rp 0.
            </p>
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-[#F7EEDB] dark:bg-[#3A0A15] text-[#6E1223] dark:text-amber-200 hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-[#7A1326] hover:bg-[#8E182E] text-amber-50 transition-colors cursor-pointer"
            >
              Ya, Reset Data
            </button>
          </div>
        </div>
      </div>
    );
  }
);

ResetModal.displayName = 'ResetModal';
