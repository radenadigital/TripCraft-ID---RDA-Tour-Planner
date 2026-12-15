import React, { useState } from 'react';
import { ArrowRight, ListChecks, Minus, Plus, Route } from 'lucide-react';
import { InfoSubTab, TripPlanState } from '../types/trip';
import { addDaysToIsoDate } from '../utils/tripUtils';
import { DatePickerField } from './DatePickerField';
import { ItineraryPlanner } from './ItineraryPlanner';
import { NotesEditor } from './NotesEditor';
import { NumberInput } from './NumberInput';
import { RoutePlanner } from './RoutePlanner';
import { TimePickerField } from './TimePickerField';

interface TripInfoSectionProps {
  state: TripPlanState;
  subTab?: InfoSubTab;
  onChangeSubTab?: (tab: InfoSubTab) => void;
  onUpdate: (patch: Partial<TripPlanState>) => void;
  onShowToast: (msg: string) => void;
  onNextStep: () => void;
}

export const TripInfoSection: React.FC<TripInfoSectionProps> = React.memo(
  ({
    state,
    subTab: controlledSubTab,
    onChangeSubTab,
    onUpdate,
    onShowToast,
    onNextStep,
  }) => {
    const [internalSubTab, setInternalSubTab] = useState<InfoSubTab>('details');
    const subTab = controlledSubTab ?? internalSubTab;
    const setSubTab = (next: InfoSubTab) => {
      setInternalSubTab(next);
      onChangeSubTab?.(next);
    };

    const applyStartDateAndSync = (isoStart: string, daysCount = state.tripDays) => {
      const safeDays = Math.max(1, daysCount || 1);
      const calculatedEnd = isoStart ? addDaysToIsoDate(isoStart, safeDays - 1) : '';
      onUpdate({
        tripDate: isoStart,
        tripEndDate: calculatedEnd,
        tripDays: safeDays,
        tripNights: Math.max(0, safeDays - 1),
      });
    };

    const applyEndDateAndSync = (isoEnd: string) => {
      const startVal = state.tripDate;
      if (startVal && isoEnd) {
        const sParts = startVal.split('-');
        const eParts = isoEnd.split('-');
        const sDate = new Date(Number(sParts[0]), Number(sParts[1]) - 1, Number(sParts[2]));
        const eDate = new Date(Number(eParts[0]), Number(eParts[1]) - 1, Number(eParts[2]));

        if (!Number.isNaN(sDate.getTime()) && !Number.isNaN(eDate.getTime())) {
          if (eDate < sDate) {
            onUpdate({
              tripEndDate: startVal,
              tripDays: 1,
              tripNights: 0,
            });
            onShowToast('Tanggal kepulangan disesuaikan agar tidak sebelum tanggal berangkat.');
            return;
          }
          const diffDays = Math.round((eDate.getTime() - sDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
          onUpdate({
            tripEndDate: isoEnd,
            tripDays: diffDays,
            tripNights: Math.max(0, diffDays - 1),
          });
          return;
        }
      } else if (!startVal && isoEnd) {
        const safeDays = Math.max(1, state.tripDays || 1);
        const inferredStart = addDaysToIsoDate(isoEnd, -(safeDays - 1));
        onUpdate({
          tripDate: inferredStart,
          tripEndDate: isoEnd,
        });
        return;
      }
      onUpdate({ tripEndDate: isoEnd });
    };

    const handleInvalidDateToast = () => {
      onShowToast('Format tanggal tidak valid. Gunakan DD/MM/YYYY (contoh: 17/08/2026).');
    };

    const totalAllPax = (Number(state.payingPax) || 2) + (Number(state.freePax) || 0);

    const totalItineraryCount = Object.values(state.itinerary || {}).reduce(
      (sum, list) => sum + (list?.length || 0),
      0
    );
    const totalRouteCount = (state.routes || []).length;

    return (
      <section
        aria-labelledby="heading-info-trip"
        className="bg-[#FFFDF9] dark:bg-[#290810] rounded-2xl border border-amber-300/75 dark:border-amber-500/25 p-5 sm:p-6 space-y-6 shadow-sm"
      >
        <div className="border-b border-amber-200/70 dark:border-[#521623] pb-4 space-y-4">
          <div>
            <h2 id="heading-info-trip" className="text-lg font-bold text-[#5C0E1D] dark:text-amber-50">
              01. Info Trip, Rute & Rencana Perjalanan
            </h2>
            <p className="text-sm text-stone-600 dark:text-amber-100/75 mt-1">
              Lengkapi identitas paket rombongan, rencanakan rute utama beserta alternatifnya, serta susun itinerary harian.
            </p>
          </div>

          {/* Sub-tab Switcher */}
          <div
            role="tablist"
            aria-label="Sub-bagian Info Trip"
            className="inline-flex max-w-full overflow-x-auto p-1 rounded-xl bg-[#F7EEDB] dark:bg-[#190409] border border-amber-200/80 dark:border-[#521623] gap-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'details'}
              onClick={() => setSubTab('details')}
              className={`min-h-[40px] px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                subTab === 'details'
                  ? 'bg-white dark:bg-[#470C1A] text-[#7A1326] dark:text-amber-300 shadow-xs'
                  : 'text-stone-600 dark:text-amber-100/70 hover:text-[#7A1326] dark:hover:text-amber-200'
              }`}
            >
              Detail Perjalanan
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'route'}
              onClick={() => setSubTab('route')}
              className={`min-h-[40px] px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                subTab === 'route'
                  ? 'bg-white dark:bg-[#470C1A] text-[#7A1326] dark:text-amber-300 shadow-xs'
                  : 'text-stone-600 dark:text-amber-100/70 hover:text-[#7A1326] dark:hover:text-amber-200'
              }`}
            >
              <Route className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Rute & Alternatif ({totalRouteCount})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'itinerary'}
              onClick={() => setSubTab('itinerary')}
              className={`min-h-[40px] px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                subTab === 'itinerary'
                  ? 'bg-white dark:bg-[#470C1A] text-[#7A1326] dark:text-amber-300 shadow-xs'
                  : 'text-stone-600 dark:text-amber-100/70 hover:text-[#7A1326] dark:hover:text-amber-200'
              }`}
            >
              <ListChecks className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Itinerary Harian ({totalItineraryCount})</span>
            </button>
          </div>
        </div>

        {subTab === 'route' ? (
          <>
            <RoutePlanner
              tripDestination={state.tripDestination}
              routes={state.routes || []}
              onUpdateRoutes={(next) => onUpdate({ routes: next })}
              onShowToast={onShowToast}
            />

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-amber-200/70 dark:border-[#521623]">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSubTab('details')}
                  className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold text-[#6E1223] dark:text-amber-200 bg-[#F7EEDB] dark:bg-[#3A0A15] hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Kembali ke Detail
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('itinerary')}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold text-[#6E1223] dark:text-amber-200 bg-[#F7EEDB] dark:bg-[#3A0A15] hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ListChecks className="w-4 h-4" aria-hidden="true" />
                  <span>Susun Itinerary ({totalItineraryCount})</span>
                </button>
              </div>
              <button
                type="button"
                onClick={onNextStep}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold bg-[#7A1326] hover:bg-[#8E182E] dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-50 dark:text-[#28060D] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              >
                <span>Lanjut ke Rincian Biaya</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </>
        ) : subTab === 'itinerary' ? (
          <>
            <ItineraryPlanner
              tripDays={state.tripDays}
              tripDate={state.tripDate}
              itinerary={state.itinerary || {}}
              onUpdateItinerary={(next) => onUpdate({ itinerary: next })}
              onShowToast={onShowToast}
            />

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-amber-200/70 dark:border-[#521623]">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSubTab('details')}
                  className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold text-[#6E1223] dark:text-amber-200 bg-[#F7EEDB] dark:bg-[#3A0A15] hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Kembali ke Detail
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('route')}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold text-[#6E1223] dark:text-amber-200 bg-[#F7EEDB] dark:bg-[#3A0A15] hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Route className="w-4 h-4" aria-hidden="true" />
                  <span>Atur Rute ({totalRouteCount})</span>
                </button>
              </div>
              <button
                type="button"
                onClick={onNextStep}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold bg-[#7A1326] hover:bg-[#8E182E] dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-50 dark:text-[#28060D] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              >
                <span>Lanjut ke Rincian Biaya</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </>
        ) : (
          <>

        {/* Nama & Tujuan */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="tripTitle"
              className="block text-xs font-semibold text-stone-700 dark:text-amber-100/90 mb-1.5"
            >
              Nama Paket / Judul Acara
            </label>
            <input
              id="tripTitle"
              type="text"
              value={state.tripTitle}
              onChange={(e) => onUpdate({ tripTitle: e.target.value })}
              placeholder="Misal: Family Gathering Lembang"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-sm font-medium text-stone-900 dark:text-amber-50 placeholder:text-stone-400 dark:placeholder:text-amber-200/40 focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 focus:border-[#7A1326] dark:focus:border-amber-400 transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="tripDestination"
              className="block text-xs font-semibold text-stone-700 dark:text-amber-100/90 mb-1.5"
            >
              Kota / Tujuan Utama
            </label>
            <input
              id="tripDestination"
              type="text"
              value={state.tripDestination}
              onChange={(e) => onUpdate({ tripDestination: e.target.value })}
              placeholder="Misal: Bandung / Yogyakarta / Bali"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-sm font-medium text-stone-900 dark:text-amber-50 placeholder:text-stone-400 dark:placeholder:text-amber-200/40 focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 focus:border-[#7A1326] dark:focus:border-amber-400 transition-colors"
            />
          </div>
        </div>

        {/* Tanggal & Durasi */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* Tanggal Berangkat */}
          <DatePickerField
            id="tripDateText"
            label="Tanggal Berangkat"
            value={state.tripDate}
            rangeStart={state.tripDate}
            rangeEnd={state.tripEndDate}
            alignPopover="left"
            calendarAriaLabel="Pilih tanggal berangkat dari kalender"
            onSelectIso={(iso) => applyStartDateAndSync(iso)}
            onClear={() => onUpdate({ tripDate: '' })}
            onInvalidInput={handleInvalidDateToast}
          />

          {/* Tanggal Kepulangan */}
          <DatePickerField
            id="tripEndDateText"
            label="Tanggal Kepulangan"
            value={state.tripEndDate}
            minDate={state.tripDate || undefined}
            rangeStart={state.tripDate}
            rangeEnd={state.tripEndDate}
            alignPopover="right"
            calendarAriaLabel="Pilih tanggal kepulangan dari kalender"
            onSelectIso={(iso) => applyEndDateAndSync(iso)}
            onClear={() => onUpdate({ tripEndDate: '' })}
            onInvalidInput={handleInvalidDateToast}
          />

          {/* Lama Wisata (Hari) */}
          <div>
            <label
              htmlFor="tripDays"
              className="block text-xs font-semibold text-stone-700 dark:text-amber-100/90 mb-1.5"
            >
              Lama Wisata (Hari)
            </label>
            <div className="flex items-center border border-amber-200 dark:border-[#631D2D] rounded-xl overflow-hidden bg-[#FDF7EC] dark:bg-[#190409]">
              <button
                type="button"
                aria-label="Kurangi jumlah hari"
                onClick={() => {
                  const next = Math.max(1, state.tripDays - 1);
                  if (state.tripDate) {
                    applyStartDateAndSync(state.tripDate, next);
                  } else {
                    onUpdate({ tripDays: next, tripNights: Math.max(0, next - 1) });
                  }
                }}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#7A1326] dark:text-amber-300 hover:bg-amber-100/70 dark:hover:bg-[#3A0B16] transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </button>
              <NumberInput
                id="tripDays"
                min={1}
                value={state.tripDays}
                onValueChange={(next) => {
                  if (state.tripDate) {
                    applyStartDateAndSync(state.tripDate, next);
                  } else {
                    onUpdate({ tripDays: next, tripNights: Math.max(0, next - 1) });
                  }
                }}
                className="w-full min-h-[44px] text-center bg-white dark:bg-[#140307] text-sm font-bold text-stone-900 dark:text-amber-50 tabular-nums focus:outline-none"
              />
              <button
                type="button"
                aria-label="Tambah jumlah hari"
                onClick={() => {
                  const next = state.tripDays + 1;
                  if (state.tripDate) {
                    applyStartDateAndSync(state.tripDate, next);
                  } else {
                    onUpdate({ tripDays: next, tripNights: Math.max(0, next - 1) });
                  }
                }}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#7A1326] dark:text-amber-300 hover:bg-amber-100/70 dark:hover:bg-[#3A0B16] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Menginap (Malam) */}
          <div>
            <label
              htmlFor="tripNights"
              className="block text-xs font-semibold text-stone-700 dark:text-amber-100/90 mb-1.5"
            >
              Menginap (Malam)
            </label>
            <div className="flex items-center border border-amber-200 dark:border-[#631D2D] rounded-xl overflow-hidden bg-[#FDF7EC] dark:bg-[#190409]">
              <button
                type="button"
                aria-label="Kurangi jumlah malam"
                onClick={() =>
                  onUpdate({ tripNights: Math.max(0, state.tripNights - 1) })
                }
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#7A1326] dark:text-amber-300 hover:bg-amber-100/70 dark:hover:bg-[#3A0B16] transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </button>
              <NumberInput
                id="tripNights"
                min={0}
                value={state.tripNights}
                onValueChange={(val) => onUpdate({ tripNights: val })}
                className="w-full min-h-[44px] text-center bg-white dark:bg-[#140307] text-sm font-bold text-stone-900 dark:text-amber-50 tabular-nums focus:outline-none"
              />
              <button
                type="button"
                aria-label="Tambah jumlah malam"
                onClick={() => onUpdate({ tripNights: state.tripNights + 1 })}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#7A1326] dark:text-amber-300 hover:bg-amber-100/70 dark:hover:bg-[#3A0B16] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Jam Berangkat & Estimasi Tiba Pulang (24 Jam) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <TimePickerField
            id="departureTime"
            label="Jam Kumpul / Berangkat (24 Jam)"
            value={state.departureTime || ''}
            placeholder="Pilih jam berangkat"
            alignPopover="left"
            helperText="Format 24 jam (00:00 – 23:59)"
            onChange={(nextTime) => onUpdate({ departureTime: nextTime })}
          />

          <TimePickerField
            id="returnTime"
            label="Estimasi Jam Tiba Pulang (24 Jam)"
            value={state.returnTime || ''}
            placeholder="Pilih jam tiba pulang"
            alignPopover="right"
            helperText="Opsional · Format 24 jam (00:00 – 23:59)"
            onChange={(nextTime) => onUpdate({ returnTime: nextTime })}
          />
        </div>

        {/* Rombongan Peserta & Panitia */}
        <div className="pt-4 border-t border-amber-200/70 dark:border-[#521623] grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="flex items-baseline justify-between gap-2 mb-1.5">
              <label
                htmlFor="payingPax"
                className="text-xs font-semibold text-stone-900 dark:text-amber-50"
              >
                Jumlah Peserta Berbayar
              </label>
              <span className="text-xs text-stone-500 dark:text-amber-200/70">
                Min. 2 orang
              </span>
            </div>
            <div className="flex items-center border border-amber-300 dark:border-amber-500/40 rounded-xl overflow-hidden bg-[#FDF5E6] dark:bg-[#3A0B16]">
              <button
                type="button"
                aria-label="Kurangi peserta berbayar"
                onClick={() =>
                  onUpdate({ payingPax: Math.max(2, state.payingPax - 1) })
                }
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#7A1326] dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-[#4D0F1E] transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </button>
              <NumberInput
                id="payingPax"
                min={2}
                value={state.payingPax}
                onValueChange={(val) => onUpdate({ payingPax: val })}
                className="w-full min-h-[44px] text-center bg-white dark:bg-[#140307] text-base font-extrabold text-stone-900 dark:text-amber-50 tabular-nums focus:outline-none"
              />
              <button
                type="button"
                aria-label="Tambah peserta berbayar"
                onClick={() => onUpdate({ payingPax: state.payingPax + 1 })}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#7A1326] dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-[#4D0F1E] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <p className="text-xs text-stone-500 dark:text-amber-200/70 mt-1.5">
              Total biaya paket dibagi rata ke jumlah peserta ini.
            </p>
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-2 mb-1.5">
              <label
                htmlFor="freePax"
                className="text-xs font-semibold text-stone-900 dark:text-amber-50"
              >
                Panitia / Pendamping (Free)
              </label>
              <span className="text-xs text-stone-500 dark:text-amber-200/70">
                Total rombongan: <strong className="text-[#7A1326] dark:text-amber-300 tabular-nums">{totalAllPax} org</strong>
              </span>
            </div>
            <div className="flex items-center border border-amber-200 dark:border-[#631D2D] rounded-xl overflow-hidden bg-[#FDF7EC] dark:bg-[#190409]">
              <button
                type="button"
                aria-label="Kurangi panitia pendamping"
                onClick={() =>
                  onUpdate({ freePax: Math.max(0, state.freePax - 1) })
                }
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#7A1326] dark:text-amber-300 hover:bg-amber-100/70 dark:hover:bg-[#3A0B16] transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </button>
              <NumberInput
                id="freePax"
                min={0}
                value={state.freePax}
                onValueChange={(val) => onUpdate({ freePax: val })}
                className="w-full min-h-[44px] text-center bg-white dark:bg-[#140307] text-base font-extrabold text-stone-900 dark:text-amber-50 tabular-nums focus:outline-none"
              />
              <button
                type="button"
                aria-label="Tambah panitia pendamping"
                onClick={() => onUpdate({ freePax: state.freePax + 1 })}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#7A1326] dark:text-amber-300 hover:bg-amber-100/70 dark:hover:bg-[#3A0B16] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <p className="text-xs text-stone-500 dark:text-amber-200/70 mt-1.5">
              Ikut dihitung pada tiket, hotel, dan konsumsi rombongan.
            </p>
          </div>
        </div>

        {/* Catatan */}
        <NotesEditor
          id="tripNotes"
          label="Catatan & Titik Kumpul (Opsional)"
          value={state.tripNotes}
          onChange={(nextNotes) => onUpdate({ tripNotes: nextNotes })}
          placeholder="Misal: Kumpul di halaman kantor pukul 05.30 WIB. Tekan Enter untuk menambah poin."
        />

        {/* Next Step CTA */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSubTab('route')}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold bg-[#F7EEDB] dark:bg-[#3A0A15] hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] text-[#6E1223] dark:text-amber-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Route className="w-4 h-4" aria-hidden="true" />
              <span>Atur Rute ({totalRouteCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setSubTab('itinerary')}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold bg-[#F7EEDB] dark:bg-[#3A0A15] hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] text-[#6E1223] dark:text-amber-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ListChecks className="w-4 h-4" aria-hidden="true" />
              <span>Susun Itinerary ({totalItineraryCount})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onNextStep}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold bg-[#7A1326] hover:bg-[#8E182E] dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-50 dark:text-[#28060D] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <span>Lanjut ke Rincian Biaya</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
          </>
        )}
      </section>
    );
  }
);

TripInfoSection.displayName = 'TripInfoSection';
