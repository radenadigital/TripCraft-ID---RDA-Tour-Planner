import React, { useEffect } from 'react';
import { FileDown, Printer, X } from 'lucide-react';
import { BusinessProfile, TripCalculation, TripPlanState } from '../types/trip';
import { PrintReport } from './PrintReport';

interface PdfExportModalProps {
  open: boolean;
  state: TripPlanState;
  calc: TripCalculation;
  businessProfile?: BusinessProfile;
  onClose: () => void;
  onDownloadPdf: () => void;
  onPrintBrowser: () => void;
}

export const PdfExportModal: React.FC<PdfExportModalProps> = React.memo(
  ({ open, state, calc, businessProfile, onClose, onDownloadPdf, onPrintBrowser }) => {
    useEffect(() => {
      if (!open) return;
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          onClose();
        }
      };
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }, [open, onClose]);

    if (!open) return null;

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pdf-modal-title"
        className="no-print fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            onClose();
          }
        }}
      >
        <div className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl bg-[#FFFDF9] dark:bg-[#290810] border border-amber-300/80 dark:border-amber-500/35 shadow-2xl overflow-hidden">
          {/* Modal Toolbar */}
          <div className="px-4 sm:px-6 py-3.5 border-b border-amber-200/80 dark:border-[#521623] bg-[#FFFBF2] dark:bg-[#1E050B] flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <h2
                id="pdf-modal-title"
                className="text-sm sm:text-base font-bold text-[#4A0B17] dark:text-amber-50"
              >
                Pratinjau & Ekspor Laporan PDF
              </h2>
              <p className="text-xs text-stone-600 dark:text-amber-200/75 truncate">
                Format A4 resmi · Siap diunduh sebagai file .pdf atau dicetak
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onDownloadPdf}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold bg-[#7A1326] hover:bg-[#8E182E] dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-50 dark:text-[#28060D] transition-colors cursor-pointer whitespace-nowrap"
              >
                <FileDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Unduh File PDF (.pdf)</span>
              </button>

              <button
                type="button"
                onClick={onPrintBrowser}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold bg-[#F7EEDB] dark:bg-[#3A0A15] hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] text-[#6E1223] dark:text-amber-200 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Cetak Printer</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup pratinjau PDF"
                className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-stone-500 dark:text-amber-200/75 hover:bg-[#F7EEDB] dark:hover:bg-[#3A0A15] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Scrollable A4 Document Preview */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-6 bg-stone-200/75 dark:bg-[#140307]">
            <PrintReport
              state={state}
              calc={calc}
              businessProfile={businessProfile}
              previewMode
            />
          </div>
        </div>
      </div>
    );
  }
);

PdfExportModal.displayName = 'PdfExportModal';
