import React from 'react';
import { ArrowLeft, Calendar, CheckCircle2, Copy, Pencil, Printer, Route } from 'lucide-react';
import { BusinessProfile, CostCategory, InfoSubTab, NavTab, TripCalculation, TripPlanState } from '../types/trip';
import {
  addDaysToIsoDate,
  buildWhatsAppSummary,
  calculateGeneralRosterStats,
  calculateRosterStats,
  CATEGORY_META,
  formatIndoDate,
  formatRouteChain,
  formatRupiah,
} from '../utils/tripUtils';

interface SummaryPanelProps {
  state: TripPlanState;
  calc: TripCalculation;
  businessProfile?: BusinessProfile;
  variant?: 'sidebar' | 'full';
  onCopyWhatsApp: () => void;
  onExportPdf: () => void;
  onPrevStep?: () => void;
  onNavigateTab?: (tab: NavTab, infoSubTab?: InfoSubTab) => void;
}

export const SummaryPanel: React.FC<SummaryPanelProps> = React.memo(
  ({
    state,
    calc,
    businessProfile,
    variant = 'sidebar',
    onCopyWhatsApp,
    onExportPdf,
    onPrevStep,
    onNavigateTab,
  }) => {
    const timeSuffix = state.departureTime?.trim()
      ? ` · Pukul ${state.departureTime.trim()}`
      : '';
    const dateRangeLabel =
      state.tripDate && state.tripEndDate
        ? `${formatIndoDate(state.tripDate)} – ${formatIndoDate(state.tripEndDate)} · ${state.tripDays}H ${state.tripNights}M${timeSuffix}`
        : state.tripDate
          ? `Berangkat ${formatIndoDate(state.tripDate)} · ${state.tripDays}H ${state.tripNights}M${timeSuffix}`
          : `Durasi ${state.tripDays} Hari ${state.tripNights} Malam${timeSuffix}`;

    const whatsappPreview =
      variant === 'full' ? buildWhatsAppSummary(state, calc, businessProfile) : '';

    const categories: CostCategory[] = [
      'transport',
      'accommodation',
      'tickets',
      'consumption',
    ];

    return (
      <div className="space-y-6">
        {variant === 'full' && (onPrevStep || onNavigateTab) && (
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {onPrevStep && (
              <button
                type="button"
                onClick={onPrevStep}
                className="inline-flex items-center gap-2 px-4 py-2 min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold bg-[#FFFDF9] hover:bg-[#F7EEDB] text-[#6E1223] border border-amber-300/80 dark:bg-[#290810] dark:hover:bg-[#3A0A15] dark:text-amber-200 dark:border-amber-500/35 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Kembali ke Panitia/Survey</span>
              </button>
            )}

            {onNavigateTab && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigateTab('info', 'details')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-[#3E0914]/85 hover:bg-[#520D1B] text-amber-100 border border-amber-400/30 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Pencil className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                  <span>Edit Info Trip</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('info', 'route')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-[#3E0914]/85 hover:bg-[#520D1B] text-amber-100 border border-amber-400/30 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Pencil className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                  <span>Edit Rute</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('budget')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-[#3E0914]/85 hover:bg-[#520D1B] text-amber-100 border border-amber-400/30 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Pencil className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                  <span>Edit Biaya</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('roster')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-[#3E0914]/85 hover:bg-[#520D1B] text-amber-100 border border-amber-400/30 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Pencil className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                  <span>Edit Rombongan</span>
                </button>
              </div>
            )}
          </div>
        )}

        <div className="bg-[#FFFDF9] dark:bg-[#290810] rounded-2xl border border-amber-300/75 dark:border-amber-500/25 overflow-hidden">
          {/* Primary Highlight Header */}
          <div className="p-5 bg-gradient-to-br from-[#6D1122] via-[#7F172A] to-[#9A3412] dark:from-[#4C0A17] dark:via-[#6A1021] dark:to-[#854D0E] text-amber-50 space-y-2 border-b border-amber-400/30">
            <div className="flex items-baseline justify-between gap-2 text-xs text-amber-100/90">
              <span className="font-semibold">Estimasi Biaya per Peserta</span>
              <span className="tabular-nums">
                {calc.payingPax} peserta · {calc.freePax} panitia
              </span>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold tracking-tight text-amber-300 tabular-nums">
                {formatRupiah(calc.finalPerPax)}
              </span>
              <span className="text-xs text-amber-100/85">/ orang</span>
            </div>

            {calc.roundingSurplus > 0 && (
              <p className="text-xs text-amber-200 tabular-nums">
                Termasuk selisih pembulatan: +{formatRupiah(calc.roundingSurplus)}
              </p>
            )}

            <div className="pt-2.5 border-t border-amber-400/25 flex items-center gap-2 text-xs text-amber-100">
              <Calendar className="w-3.5 h-3.5 shrink-0 text-amber-300" aria-hidden="true" />
              <span className="truncate">{dateRangeLabel}</span>
            </div>
          </div>

          {/* Breakdown Rows */}
          <div className="p-5 space-y-4">
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between text-stone-600 dark:text-amber-100/75">
                <span>1. Transportasi</span>
                <span className="font-semibold text-stone-900 dark:text-amber-50 tabular-nums">
                  {formatRupiah(calc.transportTotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-stone-600 dark:text-amber-100/75">
                <span>2. Penginapan</span>
                <span className="font-semibold text-stone-900 dark:text-amber-50 tabular-nums">
                  {formatRupiah(calc.accommodationTotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-stone-600 dark:text-amber-100/75">
                <span>3. Tiket Objek Wisata</span>
                <span className="font-semibold text-stone-900 dark:text-amber-50 tabular-nums">
                  {formatRupiah(calc.ticketsTotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-stone-600 dark:text-amber-100/75">
                <span>4. Konsumsi & Lainnya</span>
                <span className="font-semibold text-stone-900 dark:text-amber-50 tabular-nums">
                  {formatRupiah(calc.consumptionTotal)}
                </span>
              </div>

              <div className="pt-2.5 border-t border-dashed border-amber-200 dark:border-[#521623] flex items-center justify-between font-bold text-[#4A0B17] dark:text-amber-50">
                <span>Total Biaya Operasional</span>
                <span className="tabular-nums">{formatRupiah(calc.operationalTotal)}</span>
              </div>

              <div className="flex items-center justify-between text-amber-700 dark:text-amber-400 text-xs sm:text-sm">
                <span>+ Dana Cadangan</span>
                <span className="font-semibold tabular-nums">
                  {formatRupiah(calc.contingencyTotal)}
                </span>
              </div>

              <div className="flex items-center justify-between text-[#7A1326] dark:text-amber-300 text-xs sm:text-sm">
                <span>+ Panitia/Survey</span>
                <span className="font-semibold tabular-nums">
                  {formatRupiah(calc.commissionTotal)}
                </span>
              </div>

              <div className="pt-3 border-t border-amber-200/80 dark:border-[#521623] flex items-baseline justify-between">
                <div>
                  <span className="block text-xs font-bold text-stone-600 dark:text-amber-200/80">
                    Grand Total Paket
                  </span>
                  <span className="text-xs text-stone-500 dark:text-amber-200/65">
                    Total {calc.totalAllPax} orang rombongan
                  </span>
                </div>
                <span className="text-lg font-extrabold text-[#4A0B17] dark:text-amber-300 tabular-nums">
                  {formatRupiah(calc.finalGrandTotal)}
                </span>
              </div>
            </div>

            {/* Allocation Bar */}
            <div className="pt-2">
              <div className="flex items-center justify-between text-xs font-semibold text-stone-700 dark:text-amber-100/85 mb-2">
                <span>Proporsi Alokasi Anggaran</span>
                <span className="text-stone-400 dark:text-amber-200/50 tabular-nums">100%</span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#EFE1C4] dark:bg-[#180409] overflow-hidden flex">
                <div
                  style={{ width: `${calc.percentages.transport}%` }}
                  className="bg-amber-500"
                  title="Transportasi"
                />
                <div
                  style={{ width: `${calc.percentages.accommodation}%` }}
                  className="bg-[#9E1B32]"
                  title="Penginapan"
                />
                <div
                  style={{ width: `${calc.percentages.tickets}%` }}
                  className="bg-yellow-500"
                  title="Tiket Wisata"
                />
                <div
                  style={{ width: `${calc.percentages.consumption}%` }}
                  className="bg-orange-600"
                  title="Konsumsi & Lainnya"
                />
                <div
                  style={{ width: `${calc.percentages.commissionAndReserve}%` }}
                  className="bg-[#5A0E1D] dark:bg-amber-300"
                  title="Panitia/Survey & Cadangan"
                />
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 mt-3 text-xs text-stone-600 dark:text-amber-100/75">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                    Transport
                  </span>
                  <span className="font-semibold tabular-nums">{calc.percentages.transport}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#9E1B32] shrink-0" />
                    Penginapan
                  </span>
                  <span className="font-semibold tabular-nums">{calc.percentages.accommodation}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-yellow-500 shrink-0" />
                    Wisata
                  </span>
                  <span className="font-semibold tabular-nums">{calc.percentages.tickets}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-orange-600 shrink-0" />
                    Konsumsi
                  </span>
                  <span className="font-semibold tabular-nums">{calc.percentages.consumption}%</span>
                </div>
                <div className="flex items-center justify-between col-span-2 pt-1 border-t border-amber-200/60 dark:border-[#521623]">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#5A0E1D] dark:bg-amber-300 shrink-0" />
                    Panitia/Survey &amp; Cadangan
                  </span>
                  <span className="font-semibold tabular-nums">
                    {calc.percentages.commissionAndReserve}%
                  </span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 space-y-2.5">
              <button
                type="button"
                onClick={onExportPdf}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl font-semibold text-sm bg-[#7A1326] hover:bg-[#8E182E] dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-50 dark:text-[#28060D] flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Cetak / Ekspor Laporan PDF</span>
              </button>

              <button
                type="button"
                onClick={onCopyWhatsApp}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl font-semibold text-xs sm:text-sm bg-[#F7EEDB] dark:bg-[#3A0A15] hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] text-[#6E1223] dark:text-amber-200 flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Salin Ringkasan untuk WhatsApp</span>
              </button>
            </div>
          </div>
        </div>

        {/* Full View Extras: Itemized Table Preview & WhatsApp Message Preview */}
        {variant === 'full' && (
          <>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* Compact RAB Table Preview */}
            <div className="bg-[#FFFDF9] dark:bg-[#290810] rounded-2xl border border-amber-300/75 dark:border-amber-500/25 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[#4A0B17] dark:text-amber-50">
                  Pratinjau Daftar Kebutuhan
                </h3>
                {onNavigateTab && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab('budget')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold bg-[#F7EEDB] dark:bg-[#3A0A15] text-[#7A1326] dark:text-amber-300 hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Ubah</span>
                  </button>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-amber-200 dark:border-[#521623] text-stone-600 dark:text-amber-200/75 text-left">
                      <th className="py-2 pr-3 font-semibold">Uraian</th>
                      <th className="py-2 px-2 font-semibold text-right">Qty</th>
                      <th className="py-2 pl-2 font-semibold text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-200/60 dark:divide-[#521623]/80">
                    {categories.flatMap((cat) =>
                      (state.items[cat] || []).map((item) => {
                        const sub =
                          (Number(item.qty) || 0) *
                          (Number(item.price) || 0) *
                          (Number(item.mult) || 1);
                        return (
                          <tr key={item.id}>
                            <td className="py-2.5 pr-3">
                              <span className="block font-medium text-stone-900 dark:text-amber-50">
                                {item.name || 'Item tanpa nama'}
                              </span>
                              <span className="text-xs text-stone-500 dark:text-amber-200/65">
                                {CATEGORY_META[cat].shortTitle} · {formatRupiah(item.price)}
                              </span>
                            </td>
                            <td className="py-2.5 px-2 text-right text-stone-600 dark:text-amber-100/80 tabular-nums whitespace-nowrap">
                              {item.qty} × {item.mult} {item.multLabel}
                            </td>
                            <td className="py-2.5 pl-2 text-right font-semibold text-[#6E1223] dark:text-amber-300 tabular-nums whitespace-nowrap">
                              {formatRupiah(sub)}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* WhatsApp Text Preview */}
            <div className="bg-[#FFFDF9] dark:bg-[#290810] rounded-2xl border border-amber-300/75 dark:border-amber-500/25 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[#4A0B17] dark:text-amber-50">
                  Pratinjau Pesan WhatsApp
                </h3>
                <button
                  type="button"
                  onClick={onCopyWhatsApp}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold bg-[#F7EEDB] dark:bg-[#3A0A15] text-[#7A1326] dark:text-amber-300 hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] transition-colors cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Salin</span>
                </button>
              </div>
              <pre className="p-4 rounded-xl bg-[#FDF7EC] dark:bg-[#140307] border border-amber-200/80 dark:border-[#521623] text-xs leading-relaxed text-stone-700 dark:text-amber-100/90 font-mono whitespace-pre-wrap break-words">
                {whatsappPreview}
              </pre>
            </div>
          </div>

          {/* Planned Route & Alternative Routes Preview */}
          {(state.routes || []).length > 0 && (() => {
            const routesList = state.routes || [];
            const depRoutes = routesList.filter(
              (r) => (r.direction ?? 'departure') === 'departure'
            );
            const retRoutes = routesList.filter((r) => r.direction === 'return');

            const renderDirectionGroup = (
              groupTitle: string,
              groupRoutes: typeof routesList
            ) => {
              if (groupRoutes.length === 0) return null;
              const ordered = [
                ...groupRoutes.filter((r) => r.isPrimary),
                ...groupRoutes.filter((r) => !r.isPrimary),
              ];
              let altIdx = 0;

              return (
                <div className="space-y-2.5">
                  <h4 className="text-xs sm:text-sm font-bold text-[#6E1223] dark:text-amber-300 border-b border-amber-200/70 dark:border-[#521623] pb-1.5">
                    {groupTitle}
                  </h4>
                  <div className="space-y-2.5">
                    {ordered.map((route) => {
                      const label = route.isPrimary
                        ? 'Rute Utama'
                        : `Alternatif ${++altIdx}`;
                      const chain = formatRouteChain(route);
                      const meta = [
                        route.distanceKm.trim(),
                        route.durationText.trim(),
                      ]
                        .filter(Boolean)
                        .join(' · ');

                      return (
                        <div
                          key={route.id}
                          className={`p-4 rounded-xl border space-y-2 ${
                            route.isPrimary
                              ? 'bg-[#FFF9EC] dark:bg-[#2F0912] border-amber-400/90 dark:border-amber-500/50'
                              : 'bg-[#FDF7EC] dark:bg-[#1D050B] border-amber-200/80 dark:border-[#521623]'
                          }`}
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              {route.isPrimary ? (
                                <CheckCircle2
                                  className="w-4 h-4 text-[#7A1326] dark:text-amber-400 shrink-0"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Route
                                  className="w-4 h-4 text-stone-500 dark:text-amber-200/70 shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                              <span className="text-xs font-bold text-[#7A1326] dark:text-amber-300">
                                {label}
                              </span>
                              <span
                                className="text-xs text-stone-400 dark:text-amber-200/40"
                                aria-hidden="true"
                              >
                                ·
                              </span>
                              <span className="text-xs sm:text-sm font-bold text-stone-900 dark:text-amber-50">
                                {route.name || 'Rute tanpa nama'}
                              </span>
                            </div>
                            {meta && (
                              <span className="text-xs font-semibold text-[#6E1223] dark:text-amber-300 tabular-nums whitespace-nowrap">
                                {meta}
                              </span>
                            )}
                          </div>

                          {chain && (
                            <p className="text-xs sm:text-sm text-stone-700 dark:text-amber-100/90 leading-relaxed">
                              {chain}
                            </p>
                          )}

                          {(route.roadCondition.trim() || route.notes.trim()) && (
                            <p className="text-xs text-stone-500 dark:text-amber-200/65">
                              {[route.roadCondition.trim(), route.notes.trim()]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            };

            return (
              <div className="bg-[#FFFDF9] dark:bg-[#290810] rounded-2xl border border-amber-300/75 dark:border-amber-500/25 p-5 space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <h3 className="text-base font-bold text-[#4A0B17] dark:text-amber-50">
                      Rute Keberangkatan & Kepulangan
                    </h3>
                    <span className="text-xs text-stone-500 dark:text-amber-200/70 tabular-nums">
                      {depRoutes.length} berangkat · {retRoutes.length} pulang
                    </span>
                  </div>
                  {onNavigateTab && (
                    <button
                      type="button"
                      onClick={() => onNavigateTab('info', 'route')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold bg-[#F7EEDB] dark:bg-[#3A0A15] text-[#7A1326] dark:text-amber-300 hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Ubah</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                  {renderDirectionGroup('Rute Keberangkatan', depRoutes)}
                  {renderDirectionGroup('Rute Kembali / Pulang', retRoutes)}
                </div>
              </div>
            );
          })()}

          {/* Daily Itinerary Preview */}
          {(() => {
            const totalDays = Math.max(1, state.tripDays || 1);
            const daysWithItems = Array.from({ length: totalDays }, (_, i) => i + 1).filter(
              (d) => (state.itinerary?.[d] || []).length > 0
            );
            if (daysWithItems.length === 0) return null;
            return (
              <div className="bg-[#FFFDF9] dark:bg-[#290810] rounded-2xl border border-amber-300/75 dark:border-amber-500/25 p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-[#4A0B17] dark:text-amber-50">
                    Jadwal Kunjungan Harian (Itinerary)
                  </h3>
                  {onNavigateTab && (
                    <button
                      type="button"
                      onClick={() => onNavigateTab('info', 'itinerary')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold bg-[#F7EEDB] dark:bg-[#3A0A15] text-[#7A1326] dark:text-amber-300 hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Ubah</span>
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {daysWithItems.map((dayNum) => {
                    const list = state.itinerary[dayNum] || [];
                    const dayDateLabel = state.tripDate
                      ? formatIndoDate(addDaysToIsoDate(state.tripDate, dayNum - 1), 'full')
                      : null;
                    return (
                      <div
                        key={dayNum}
                        className="p-4 rounded-xl bg-[#FDF7EC] dark:bg-[#1D050B] border border-amber-200/80 dark:border-[#521623] space-y-3"
                      >
                        <div className="flex items-baseline justify-between gap-2 border-b border-amber-200/70 dark:border-[#521623] pb-2">
                          <span className="text-sm font-bold text-[#4A0B17] dark:text-amber-50">
                            Hari {dayNum}
                          </span>
                          {dayDateLabel && (
                            <span className="text-xs text-stone-500 dark:text-amber-200/65 truncate">
                              {dayDateLabel}
                            </span>
                          )}
                        </div>
                        <ul className="space-y-2.5">
                          {list.map((act) => (
                            <li key={act.id} className="flex items-start gap-3 text-xs sm:text-sm">
                              <span className="font-mono font-semibold text-[#7A1326] dark:text-amber-400 tabular-nums shrink-0 w-12">
                                {act.time || '--:--'}
                              </span>
                              <div className="min-w-0">
                                <p className="font-semibold text-stone-900 dark:text-amber-50">
                                  {act.place || 'Kegiatan wisata'}
                                </p>
                                {act.note && (
                                  <p className="text-xs text-stone-500 dark:text-amber-200/65 mt-0.5">
                                    {act.note}
                                  </p>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
          {/* General Passenger Manifest Preview */}
          {(state.generalRoster || []).length > 0 && (() => {
            const genList = state.generalRoster || [];
            const genStats = calculateGeneralRosterStats(genList);
            return (
              <div className="bg-[#FFFDF9] dark:bg-[#290810] rounded-2xl border border-amber-300/75 dark:border-amber-500/25 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <h3 className="text-base font-bold text-[#4A0B17] dark:text-amber-50">
                      Manifest Peserta Rombongan (Umum / Bis / Pesawat)
                    </h3>
                    <span className="text-xs sm:text-sm font-semibold text-[#7A1326] dark:text-amber-400 tabular-nums">
                      {genStats.participantCount} Peserta
                      {genStats.groupCount > 0 ? ` · ${genStats.groupCount} Armada` : ''}
                    </span>
                  </div>
                  {onNavigateTab && (
                    <button
                      type="button"
                      onClick={() => onNavigateTab('roster')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold bg-[#F7EEDB] dark:bg-[#3A0A15] text-[#7A1326] dark:text-amber-300 hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Ubah</span>
                    </button>
                  )}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-amber-200 dark:border-[#521623] text-stone-600 dark:text-amber-200/75 text-left">
                        <th className="py-2 pr-3 font-semibold w-8">No</th>
                        <th className="py-2 px-2 font-semibold">Nama Peserta</th>
                        <th className="py-2 px-2 font-semibold">Armada / Penerbangan</th>
                        <th className="py-2 px-2 font-semibold">Kursi / Kamar / Kode</th>
                        <th className="py-2 px-2 font-semibold">No. HP</th>
                        <th className="py-2 pl-2 font-semibold">Keterangan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-amber-200/60 dark:divide-[#521623]/80">
                      {genList.map((r, idx) => (
                        <tr key={r.id}>
                          <td className="py-2.5 pr-3 font-semibold text-stone-500 dark:text-amber-200/65 tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-2 font-semibold text-stone-900 dark:text-amber-50 whitespace-nowrap">
                            {r.participantName || '-'}
                          </td>
                          <td className="py-2.5 px-2 text-stone-700 dark:text-amber-100/85">
                            {r.transportGroup || '-'}
                          </td>
                          <td className="py-2.5 px-2 text-[#6E1223] dark:text-amber-300 font-medium tabular-nums">
                            {r.seatOrRoom || '-'}
                          </td>
                          <td className="py-2.5 px-2 text-stone-700 dark:text-amber-100/85 tabular-nums whitespace-nowrap">
                            {r.phone || '-'}
                          </td>
                          <td className="py-2.5 pl-2 text-stone-600 dark:text-amber-200/70">
                            {r.notes || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}

          {/* Touring Roster Preview */}
          {(state.roster || []).length > 0 && (() => {
            const rosterList = state.roster;
            const stats = calculateRosterStats(rosterList);
            return (
              <div className="bg-[#FFFDF9] dark:bg-[#290810] rounded-2xl border border-amber-300/75 dark:border-amber-500/25 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <h3 className="text-base font-bold text-[#4A0B17] dark:text-amber-50">
                      Daftar Rombongan & Kendaraan Touring
                    </h3>
                    <span className="text-xs sm:text-sm font-semibold text-[#7A1326] dark:text-amber-400 tabular-nums">
                      {stats.unitCount} Kendaraan · {stats.totalPeople} Orang
                    </span>
                  </div>
                  {onNavigateTab && (
                    <button
                      type="button"
                      onClick={() => onNavigateTab('roster')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold bg-[#F7EEDB] dark:bg-[#3A0A15] text-[#7A1326] dark:text-amber-300 hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Ubah</span>
                    </button>
                  )}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-amber-200 dark:border-[#521623] text-stone-600 dark:text-amber-200/75 text-left">
                        <th className="py-2 pr-3 font-semibold w-8">No</th>
                        <th className="py-2 px-2 font-semibold">Rider / Driver</th>
                        <th className="py-2 px-2 font-semibold">Penumpang</th>
                        <th className="py-2 px-2 font-semibold">Kendaraan</th>
                        <th className="py-2 px-2 font-semibold text-center">No. Plat</th>
                        <th className="py-2 pl-2 font-semibold">Keterangan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-amber-200/60 dark:divide-[#521623]/80">
                      {rosterList.map((r, idx) => (
                        <tr key={r.id}>
                          <td className="py-2.5 pr-3 font-semibold text-stone-500 dark:text-amber-200/65 tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-2 font-semibold text-stone-900 dark:text-amber-50 whitespace-nowrap">
                            {r.riderName || '-'}
                          </td>
                          <td className="py-2.5 px-2 text-stone-700 dark:text-amber-100/85">
                            {r.passengerName || '-'}
                          </td>
                          <td className="py-2.5 px-2 text-stone-700 dark:text-amber-100/85 whitespace-nowrap">
                            {r.vehicleType || '-'}
                          </td>
                          <td className="py-2.5 px-2 text-center font-mono font-bold text-[#6E1223] dark:text-amber-300 whitespace-nowrap">
                            {r.plateNumber || '-'}
                          </td>
                          <td className="py-2.5 pl-2 text-stone-600 dark:text-amber-200/70">
                            {r.notes || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}
          </>
        )}
      </div>
    );
  }
);

SummaryPanel.displayName = 'SummaryPanel';
