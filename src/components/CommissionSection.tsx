import React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import {
  CommissionType,
  ContingencyType,
  RoundingMode,
  TripCalculation,
  TripPlanState,
} from '../types/trip';
import { formatRupiah } from '../utils/tripUtils';
import { NumberInput } from './NumberInput';

interface CommissionSectionProps {
  state: TripPlanState;
  calc: TripCalculation;
  onUpdate: (patch: Partial<TripPlanState>) => void;
  onPrevStep: () => void;
  onNextStep: () => void;
}

export const CommissionSection: React.FC<CommissionSectionProps> = React.memo(
  ({ state, calc, onUpdate, onPrevStep, onNextStep }) => {
    const commissionLabel =
      state.commissionType === 'percent'
        ? 'Besar Biaya Panitia/Survey (%)'
        : state.commissionType === 'per_pax'
          ? 'Biaya Panitia/Survey per Peserta (Rp)'
          : 'Total Biaya Panitia/Survey (Rp)';

    const commissionUnit =
      state.commissionType === 'percent'
        ? '%'
        : state.commissionType === 'per_pax'
          ? 'Rp/org'
          : 'Rp';

    const contingencyLabel =
      state.contingencyType === 'percent'
        ? 'Persentase Dana Cadangan (%)'
        : 'Nominal Dana Cadangan (Rp)';

    const contingencyUnit = state.contingencyType === 'percent' ? '%' : 'Rp';

    return (
      <section
        aria-labelledby="heading-commission"
        className="bg-[#FFFDF9] dark:bg-[#290810] rounded-2xl border border-amber-300/75 dark:border-amber-500/25 p-5 sm:p-6 space-y-6"
      >
        <div className="border-b border-amber-200/70 dark:border-[#521623] pb-4">
          <h2 id="heading-commission" className="text-lg font-bold text-[#4A0B17] dark:text-amber-50">
            04. Panitia/Survey, Dana Cadangan &amp; Pembulatan
          </h2>
          <p className="text-sm text-stone-600 dark:text-amber-100/75 mt-1">
            Atur biaya panitia/survey lapangan, dana tak terduga, dan pembulatan biaya per peserta.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Panitia/Survey */}
          <div className="p-4 rounded-xl bg-[#FDF7EC] dark:bg-[#1D050B] border border-amber-200/80 dark:border-[#521623] space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-bold text-[#4A0B17] dark:text-amber-50">
                Panitia/Survey
              </span>
              <span className="text-sm font-extrabold text-[#7A1326] dark:text-amber-400 tabular-nums">
                {formatRupiah(calc.commissionBaseTotal)}
              </span>
            </div>

            <div>
              <label
                htmlFor="commissionType"
                className="block text-xs font-semibold text-stone-700 dark:text-amber-100/90 mb-1.5"
              >
                Metode Hitung Panitia/Survey
              </label>
              <select
                id="commissionType"
                value={state.commissionType}
                onChange={(e) =>
                  onUpdate({ commissionType: e.target.value as CommissionType })
                }
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-sm font-medium text-stone-900 dark:text-amber-50 focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 focus:border-[#7A1326] dark:focus:border-amber-400"
              >
                <option value="percent">Persentase (%) dari Biaya Operasional</option>
                <option value="per_pax">Nominal Tetap per Peserta (Rp / Orang)</option>
                <option value="fixed_total">Nominal Paket Keseluruhan (Rp Total)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="commissionValue"
                className="block text-xs font-semibold text-stone-700 dark:text-amber-100/90 mb-1.5"
              >
                {commissionLabel}
              </label>
              <div className="relative">
                <NumberInput
                  id="commissionValue"
                  allowDecimal
                  min={0}
                  step="any"
                  value={state.commissionValue}
                  onValueChange={(val) => onUpdate({ commissionValue: val })}
                  className="w-full min-h-[44px] pl-3.5 pr-16 py-2 rounded-xl border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-sm font-bold text-stone-900 dark:text-amber-50 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 focus:border-[#7A1326] dark:focus:border-amber-400"
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#7A1326]/70 dark:text-amber-300/70">
                  {commissionUnit}
                </span>
              </div>
            </div>
          </div>

          {/* Dana Cadangan */}
          <div className="p-4 rounded-xl bg-[#FDF7EC] dark:bg-[#1D050B] border border-amber-200/80 dark:border-[#521623] space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-bold text-[#4A0B17] dark:text-amber-50">
                Dana Cadangan / Tak Terduga
              </span>
              <span className="text-sm font-extrabold text-amber-700 dark:text-amber-400 tabular-nums">
                {formatRupiah(calc.contingencyTotal)}
              </span>
            </div>

            <div>
              <label
                htmlFor="contingencyType"
                className="block text-xs font-semibold text-stone-700 dark:text-amber-100/90 mb-1.5"
              >
                Metode Hitung Dana Cadangan
              </label>
              <select
                id="contingencyType"
                value={state.contingencyType}
                onChange={(e) =>
                  onUpdate({ contingencyType: e.target.value as ContingencyType })
                }
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-sm font-medium text-stone-900 dark:text-amber-50 focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 focus:border-[#7A1326] dark:focus:border-amber-400"
              >
                <option value="percent">Persentase (%) dari Biaya Operasional</option>
                <option value="fixed_total">Nominal Tetap Keseluruhan (Rp Total)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="contingencyValue"
                className="block text-xs font-semibold text-stone-700 dark:text-amber-100/90 mb-1.5"
              >
                {contingencyLabel}
              </label>
              <div className="relative">
                <NumberInput
                  id="contingencyValue"
                  allowDecimal
                  min={0}
                  step="any"
                  value={state.contingencyValue}
                  onValueChange={(val) => onUpdate({ contingencyValue: val })}
                  className="w-full min-h-[44px] pl-3.5 pr-12 py-2 rounded-xl border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-sm font-bold text-stone-900 dark:text-amber-50 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 focus:border-[#7A1326] dark:focus:border-amber-400"
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#7A1326]/70 dark:text-amber-300/70">
                  {contingencyUnit}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Pembulatan Harga */}
        <div className="pt-4 border-t border-amber-200/70 dark:border-[#521623] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <label
              htmlFor="roundingMode"
              className="block text-sm font-bold text-[#4A0B17] dark:text-amber-50"
            >
              Pembulatan Biaya per Peserta
            </label>
            <p className="text-xs text-stone-600 dark:text-amber-100/70 mt-0.5">
              Agar nominal patungan lebih rapi (contoh: Rp 483.200 menjadi Rp 485.000).
            </p>
          </div>

          <select
            id="roundingMode"
            value={state.roundingMode}
            onChange={(e) =>
              onUpdate({ roundingMode: e.target.value as RoundingMode })
            }
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-sm font-semibold text-stone-900 dark:text-amber-50 focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 focus:border-[#7A1326] dark:focus:border-amber-400"
          >
            <option value="none">Tanpa Pembulatan (Apa Adanya)</option>
            <option value="1000">Bulatkan ke Atas Rp 1.000</option>
            <option value="5000">Bulatkan ke Atas Rp 5.000</option>
            <option value="10000">Bulatkan ke Atas Rp 10.000</option>
          </select>
        </div>

        {calc.roundingSurplus > 0 && (
          <p className="text-xs text-stone-600 dark:text-amber-100/80">
            Selisih pembulatan masuk ke pos Panitia/Survey:{' '}
            <strong className="text-[#7A1326] dark:text-amber-400 tabular-nums">
              +{formatRupiah(calc.roundingSurplus)}
            </strong>
          </p>
        )}

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onPrevStep}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold bg-[#F7EEDB] dark:bg-[#3A0A15] hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] text-[#6E1223] dark:text-amber-200 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Kembali ke Rombongan</span>
          </button>

          <button
            type="button"
            onClick={onNextStep}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold bg-[#7A1326] hover:bg-[#8E182E] dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-50 dark:text-[#28060D] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ml-auto"
          >
            <span>Lihat Ringkasan & Ekspor</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    );
  }
);

CommissionSection.displayName = 'CommissionSection';
