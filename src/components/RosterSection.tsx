import React, { useMemo } from 'react';
import { ArrowLeft, ArrowRight, Car, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { RosterEntry } from '../types/trip';
import { calculateRosterStats } from '../utils/tripUtils';

interface RosterRowProps {
  row: RosterEntry;
  index: number;
  onUpdateField: (id: string, field: keyof RosterEntry, value: string) => void;
  onRemove: (id: string) => void;
}

const RosterRow: React.FC<RosterRowProps> = React.memo(
  ({ row, index, onUpdateField, onRemove }) => {
    return (
      <div className="p-3.5 rounded-xl bg-[#FDF7EC] dark:bg-[#1D050B] border border-amber-200/80 dark:border-[#521623]">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
          {/* Index & Mobile Delete */}
          <div className="md:col-span-1 flex items-center justify-between md:justify-center">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#EFE1C4] dark:bg-[#3A0A15] text-[#6E1223] dark:text-amber-300 font-bold text-xs tabular-nums">
              {index + 1}
            </span>
            <button
              type="button"
              onClick={() => onRemove(row.id)}
              aria-label={`Hapus peserta urutan ${index + 1}`}
              className="md:hidden min-h-[42px] min-w-[42px] flex items-center justify-center rounded-lg text-stone-400 dark:text-amber-200/50 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Nama Rider / Driver */}
          <div className="md:col-span-3">
            <label
              htmlFor={`rider-${row.id}`}
              className="block md:hidden text-xs font-medium text-stone-600 dark:text-amber-200/75 mb-1"
            >
              Nama Rider / Driver
            </label>
            <input
              id={`rider-${row.id}`}
              type="text"
              value={row.riderName}
              onChange={(e) => onUpdateField(row.id, 'riderName', e.target.value)}
              placeholder="Nama Rider / Driver..."
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-xs sm:text-sm font-semibold text-stone-900 dark:text-amber-50 placeholder:text-stone-400 dark:placeholder:text-amber-200/40 focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 focus:border-[#7A1326] dark:focus:border-amber-400"
            />
          </div>

          {/* Penumpang / Boncenger */}
          <div className="md:col-span-2">
            <label
              htmlFor={`passenger-${row.id}`}
              className="block md:hidden text-xs font-medium text-stone-600 dark:text-amber-200/75 mb-1"
            >
              Penumpang / Boncenger
            </label>
            <input
              id={`passenger-${row.id}`}
              type="text"
              value={row.passengerName}
              onChange={(e) =>
                onUpdateField(row.id, 'passengerName', e.target.value)
              }
              placeholder="Penumpang / -"
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-xs sm:text-sm text-stone-800 dark:text-amber-100 placeholder:text-stone-400 dark:placeholder:text-amber-200/40 focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 focus:border-[#7A1326] dark:focus:border-amber-400"
            />
          </div>

          {/* Jenis Kendaraan */}
          <div className="md:col-span-2">
            <label
              htmlFor={`vehicle-${row.id}`}
              className="block md:hidden text-xs font-medium text-stone-600 dark:text-amber-200/75 mb-1"
            >
              Jenis Kendaraan
            </label>
            <input
              id={`vehicle-${row.id}`}
              type="text"
              value={row.vehicleType}
              onChange={(e) =>
                onUpdateField(row.id, 'vehicleType', e.target.value)
              }
              placeholder="R2 - NMAX / R4 - Innova"
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-xs sm:text-sm text-stone-800 dark:text-amber-100 placeholder:text-stone-400 dark:placeholder:text-amber-200/40 focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 focus:border-[#7A1326] dark:focus:border-amber-400"
            />
          </div>

          {/* No. Plat */}
          <div className="md:col-span-2">
            <label
              htmlFor={`plate-${row.id}`}
              className="block md:hidden text-xs font-medium text-stone-600 dark:text-amber-200/75 mb-1"
            >
              No. Plat Kendaraan
            </label>
            <input
              id={`plate-${row.id}`}
              type="text"
              value={row.plateNumber}
              onChange={(e) =>
                onUpdateField(
                  row.id,
                  'plateNumber',
                  e.target.value.toUpperCase()
                )
              }
              placeholder="B 1234 XYZ"
              className="w-full min-h-[42px] px-2.5 py-2 rounded-lg border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-xs sm:text-sm font-bold uppercase tracking-wide text-center text-stone-900 dark:text-amber-300 tabular-nums placeholder:text-stone-400 dark:placeholder:text-amber-200/40 focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 focus:border-[#7A1326] dark:focus:border-amber-400"
            />
          </div>

          {/* Keterangan / Posisi & Desktop Delete */}
          <div className="md:col-span-2 flex items-center gap-1.5">
            <div className="flex-1 min-w-0">
              <label
                htmlFor={`notes-${row.id}`}
                className="block md:hidden text-xs font-medium text-stone-600 dark:text-amber-200/75 mb-1"
              >
                Keterangan / Posisi & No. HP
              </label>
              <input
                id={`notes-${row.id}`}
                type="text"
                value={row.notes}
                onChange={(e) => onUpdateField(row.id, 'notes', e.target.value)}
                placeholder="RC / Sweeper / No. HP"
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-xs sm:text-sm text-stone-700 dark:text-amber-100/90 placeholder:text-stone-400 dark:placeholder:text-amber-200/40 focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 focus:border-[#7A1326] dark:focus:border-amber-400"
              />
            </div>

            <button
              type="button"
              onClick={() => onRemove(row.id)}
              aria-label={`Hapus peserta urutan ${index + 1}`}
              className="hidden md:flex min-h-[42px] min-w-[40px] items-center justify-center rounded-lg text-stone-400 dark:text-amber-200/50 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors cursor-pointer shrink-0"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    );
  }
);

RosterRow.displayName = 'RosterRow';

interface RosterSectionProps {
  roster: RosterEntry[];
  onAddRosterItem: (vehicleKind: 'R2' | 'R4') => void;
  onUpdateRosterField: (
    id: string,
    field: keyof RosterEntry,
    value: string
  ) => void;
  onRemoveRosterItem: (id: string) => void;
  onSyncPax: () => void;
  onPrevStep: () => void;
  onNextStep: () => void;
}

export const RosterSection: React.FC<RosterSectionProps> = React.memo(
  ({
    roster,
    onAddRosterItem,
    onUpdateRosterField,
    onRemoveRosterItem,
    onSyncPax,
    onPrevStep,
    onNextStep,
  }) => {
    const stats = useMemo(() => calculateRosterStats(roster), [roster]);

    return (
      <section
        aria-labelledby="heading-roster"
        className="bg-[#FFFDF9] dark:bg-[#290810] rounded-2xl border border-amber-300/75 dark:border-amber-500/25 p-5 sm:p-6 space-y-5"
      >
        <div className="border-b border-amber-200/70 dark:border-[#521623] pb-4 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="heading-roster"
              className="text-lg font-bold text-[#4A0B17] dark:text-amber-50"
            >
              03. Daftar Rombongan & Kendaraan Touring
            </h2>
            <p className="text-sm text-stone-600 dark:text-amber-100/75 mt-1">
              Data Rider/Driver, penumpang (boncenger), jenis kendaraan R2/R4, nomor plat, dan posisi formasi.
            </p>
          </div>
          <span className="text-sm font-bold text-[#7A1326] dark:text-amber-400 tabular-nums whitespace-nowrap">
            {stats.unitCount} Unit · {stats.totalPeople} Orang
          </span>
        </div>

        {/* Desktop Column Headers */}
        {roster.length > 0 && (
          <div className="hidden md:grid md:grid-cols-12 gap-2.5 px-3.5 py-2 rounded-xl bg-[#F7EEDB] dark:bg-[#180409] text-xs font-semibold text-[#6E1223] dark:text-amber-200/85">
            <div className="col-span-1 text-center">No</div>
            <div className="col-span-3">Nama Rider / Driver</div>
            <div className="col-span-2">Penumpang</div>
            <div className="col-span-2">Jenis Kendaraan</div>
            <div className="col-span-2 text-center">No. Plat</div>
            <div className="col-span-2">Keterangan / Posisi</div>
          </div>
        )}

        {/* Roster List or Empty State */}
        {roster.length === 0 ? (
          <div className="py-8 px-4 rounded-xl border border-dashed border-amber-300/80 dark:border-[#5A1827] text-center space-y-3">
            <p className="text-sm text-stone-600 dark:text-amber-100/70">
              Belum ada daftar peserta atau kendaraan touring yang dicatat.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => onAddRosterItem('R2')}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold bg-[#7A1326] hover:bg-[#8E182E] dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-50 dark:text-[#28060D] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Tambah Rider (Motor R2)</span>
              </button>
              <button
                type="button"
                onClick={() => onAddRosterItem('R4')}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold bg-amber-100/80 dark:bg-[#3A0A15] text-[#6E1223] dark:text-amber-300 border border-amber-300 dark:border-amber-500/35 hover:bg-amber-200/80 dark:hover:bg-[#4B0E1C] transition-colors cursor-pointer"
              >
                <Car className="w-4 h-4" aria-hidden="true" />
                <span>Tambah Mobil (R4)</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {roster.map((row, idx) => (
              <RosterRow
                key={row.id}
                row={row}
                index={idx}
                onUpdateField={onUpdateRosterField}
                onRemove={onRemoveRosterItem}
              />
            ))}
          </div>
        )}

        {/* Actions Bar */}
        <div className="pt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onAddRosterItem('R2')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold bg-[#7A1326] hover:bg-[#8E182E] dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-50 dark:text-[#28060D] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Tambah Rider (Motor R2)</span>
          </button>

          <button
            type="button"
            onClick={() => onAddRosterItem('R4')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold bg-amber-100/80 dark:bg-[#3A0A15] text-[#6E1223] dark:text-amber-300 border border-amber-300 dark:border-amber-500/35 hover:bg-amber-200/80 dark:hover:bg-[#4B0E1C] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Car className="w-4 h-4" aria-hidden="true" />
            <span>Tambah Mobil (R4)</span>
          </button>

          <button
            type="button"
            onClick={onSyncPax}
            title="Hitung total orang dari daftar rombongan ke kolom Jumlah Peserta Berbayar"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-medium bg-[#F7EEDB] dark:bg-[#3A0A15] text-[#6E1223] dark:text-amber-200 hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>Sinkronkan ke Jumlah Peserta</span>
          </button>
        </div>

        {/* Step Navigation */}
        <div className="pt-4 border-t border-amber-200/70 dark:border-[#521623] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onPrevStep}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold bg-[#F7EEDB] dark:bg-[#3A0A15] hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] text-[#6E1223] dark:text-amber-200 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Kembali ke Rincian Biaya</span>
          </button>

          <button
            type="button"
            onClick={onNextStep}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold bg-[#7A1326] hover:bg-[#8E182E] dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-50 dark:text-[#28060D] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ml-auto"
          >
            <span>Lanjut ke Komisi</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    );
  }
);

RosterSection.displayName = 'RosterSection';
