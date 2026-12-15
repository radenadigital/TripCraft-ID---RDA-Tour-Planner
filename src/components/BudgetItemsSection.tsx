import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Plus, Trash2, Users } from 'lucide-react';
import {
  BudgetCategoryFilter,
  CostCategory,
  CostItem,
  QuickPreset,
} from '../types/trip';
import { CATEGORY_META, formatRupiah, sumCategoryItems } from '../utils/tripUtils';
import { NumberInput } from './NumberInput';

interface BudgetItemRowProps {
  category: CostCategory;
  item: CostItem;
  totalAllPax: number;
  onUpdateField: (
    category: CostCategory,
    id: string,
    field: keyof CostItem,
    value: string | number
  ) => void;
  onRemove: (category: CostCategory, id: string) => void;
}

const BudgetItemRow: React.FC<BudgetItemRowProps> = React.memo(
  ({ category, item, totalAllPax, onUpdateField, onRemove }) => {
    const lineTotal =
      (Number(item.qty) || 0) *
      (Number(item.price) || 0) *
      (Number(item.mult) || 1);

    const showMatchPaxHelper =
      (category === 'tickets' || category === 'consumption') &&
      item.qty !== totalAllPax;

    return (
      <div className="p-3.5 sm:p-4 rounded-xl bg-[#FDF7EC] dark:bg-[#1D050B] border border-amber-200/80 dark:border-[#521623] space-y-3">
        {/* Top Row: Name + Delete on Mobile */}
        <div className="flex items-start gap-2">
          <div className="flex-1 min-w-0">
            <label className="sr-only" htmlFor={`name-${item.id}`}>
              Nama Kebutuhan
            </label>
            <input
              id={`name-${item.id}`}
              type="text"
              value={item.name}
              onChange={(e) =>
                onUpdateField(category, item.id, 'name', e.target.value)
              }
              placeholder="Nama kebutuhan..."
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-sm font-semibold text-stone-900 dark:text-amber-50 placeholder:text-stone-400 dark:placeholder:text-amber-200/40 focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 focus:border-[#7A1326] dark:focus:border-amber-400 transition-colors"
            />
          </div>

          <button
            type="button"
            onClick={() => onRemove(category, item.id)}
            aria-label={`Hapus ${item.name || 'item'}`}
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-lg text-stone-400 dark:text-amber-200/50 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors cursor-pointer shrink-0"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Numeric Inputs Grid + Line Subtotal */}
        <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-end">
          <div className="sm:col-span-3">
            <div className="flex items-center justify-between gap-1 mb-1">
              <label
                htmlFor={`qty-${item.id}`}
                className="text-xs font-medium text-stone-600 dark:text-amber-200/75"
              >
                Jumlah
              </label>
              {showMatchPaxHelper && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateField(category, item.id, 'qty', totalAllPax)
                  }
                  title={`Samakan dengan total rombongan (${totalAllPax} orang)`}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7A1326] dark:text-amber-400 hover:underline cursor-pointer"
                >
                  <Users className="w-3 h-3" aria-hidden="true" />
                  <span>{totalAllPax}</span>
                </button>
              )}
            </div>
            <NumberInput
              id={`qty-${item.id}`}
              min={0}
              value={item.qty}
              onValueChange={(val) =>
                onUpdateField(category, item.id, 'qty', val)
              }
              className="w-full min-h-[42px] px-2.5 py-2 rounded-lg border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-sm font-bold text-center text-stone-900 dark:text-amber-50 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 focus:border-[#7A1326] dark:focus:border-amber-400"
            />
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor={`mult-${item.id}`}
              className="block text-xs font-medium text-stone-600 dark:text-amber-200/75 mb-1 truncate"
            >
              {item.multLabel || 'Hari/Kali'}
            </label>
            <NumberInput
              id={`mult-${item.id}`}
              min={1}
              value={item.mult}
              onValueChange={(val) =>
                onUpdateField(category, item.id, 'mult', val)
              }
              className="w-full min-h-[42px] px-2.5 py-2 rounded-lg border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-sm font-bold text-center text-stone-900 dark:text-amber-50 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 focus:border-[#7A1326] dark:focus:border-amber-400"
            />
          </div>

          <div className="col-span-2 sm:col-span-3">
            <label
              htmlFor={`price-${item.id}`}
              className="block text-xs font-medium text-stone-600 dark:text-amber-200/75 mb-1"
            >
              Harga Satuan (Rp)
            </label>
            <NumberInput
              id={`price-${item.id}`}
              min={0}
              step={1000}
              value={item.price}
              onValueChange={(val) =>
                onUpdateField(category, item.id, 'price', val)
              }
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-sm font-bold text-right text-stone-900 dark:text-amber-50 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 focus:border-[#7A1326] dark:focus:border-amber-400"
            />
          </div>

          <div className="col-span-2 sm:col-span-3 flex items-center justify-between sm:block sm:text-right pt-2 sm:pt-0 border-t sm:border-t-0 border-amber-200/70 dark:border-[#521623]">
            <span className="text-xs text-stone-500 dark:text-amber-200/70 sm:block">
              Subtotal
            </span>
            <span className="text-sm font-extrabold text-[#6E1223] dark:text-amber-300 tabular-nums">
              {formatRupiah(lineTotal)}
            </span>
          </div>
        </div>
      </div>
    );
  }
);

BudgetItemRow.displayName = 'BudgetItemRow';

interface BudgetItemsSectionProps {
  items: Record<CostCategory, CostItem[]>;
  tripDays: number;
  tripNights: number;
  totalAllPax: number;
  onAddItem: (category: CostCategory, custom?: QuickPreset) => void;
  onUpdateField: (
    category: CostCategory,
    id: string,
    field: keyof CostItem,
    value: string | number
  ) => void;
  onRemoveItem: (category: CostCategory, id: string) => void;
  onPrevStep: () => void;
  onNextStep: () => void;
}

const CATEGORY_ORDER: CostCategory[] = [
  'transport',
  'accommodation',
  'tickets',
  'consumption',
];

export const BudgetItemsSection: React.FC<BudgetItemsSectionProps> = React.memo(
  ({
    items,
    tripDays,
    tripNights,
    totalAllPax,
    onAddItem,
    onUpdateField,
    onRemoveItem,
    onPrevStep,
    onNextStep,
  }) => {
    const [activeFilter, setActiveFilter] = useState<BudgetCategoryFilter>('all');

    const presetsMap = useMemo<Record<CostCategory, QuickPreset[]>>(
      () => ({
        transport: [
          { name: 'Sewa Big Bus Pariwisata', qty: 1, price: 4000000, mult: Math.max(1, tripDays), multLabel: 'Hari' },
          { name: 'Saldo E-Toll PP', qty: 1, price: 350000, mult: 1, multLabel: 'PP' },
          { name: 'Estimasi BBM / Solar', qty: 1, price: 1200000, mult: 1, multLabel: 'Paket' },
          { name: 'Parkir & Tip Sopir/Kernet', qty: 1, price: 500000, mult: 1, multLabel: 'Paket' },
        ],
        accommodation: [
          {
            name: 'Kamar Hotel Peserta (Twin/Triple)',
            qty: Math.max(1, Math.ceil(totalAllPax / 3)),
            price: 450000,
            mult: Math.max(1, tripNights),
            multLabel: 'Malam',
          },
          {
            name: 'Kamar Panitia / Kru Bis',
            qty: 2,
            price: 400000,
            mult: Math.max(1, tripNights),
            multLabel: 'Malam',
          },
        ],
        tickets: [
          {
            name: 'Tiket Masuk Objek Wisata Utama',
            qty: totalAllPax,
            price: 75000,
            mult: 1,
            multLabel: 'Kali',
          },
          {
            name: 'Jasa Tour Guide Lokal',
            qty: 1,
            price: 400000,
            mult: Math.max(1, tripDays),
            multLabel: 'Hari',
          },
        ],
        consumption: [
          {
            name: 'Makan Rombongan (Resto Lokal)',
            qty: totalAllPax,
            price: 38000,
            mult: Math.max(1, tripDays),
            multLabel: 'Kali',
          },
          {
            name: 'Snack Box & Air Mineral Dus',
            qty: totalAllPax,
            price: 18000,
            mult: 1,
            multLabel: 'Paket',
          },
          {
            name: 'Spanduk Bis, Dokumentasi & P3K',
            qty: 1,
            price: 600000,
            mult: 1,
            multLabel: 'Paket',
          },
        ],
      }),
      [tripDays, tripNights, totalAllPax]
    );

    const visibleCategories =
      activeFilter === 'all' ? CATEGORY_ORDER : [activeFilter];

    return (
      <div className="space-y-6">
        {/* Category Filter Tabs */}
        <div className="bg-[#FFFDF9] dark:bg-[#290810] rounded-2xl border border-amber-300/75 dark:border-amber-500/25 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[#4A0B17] dark:text-amber-50">
                02. Rincian Biaya Operasional
              </h2>
              <p className="text-sm text-stone-600 dark:text-amber-100/75">
                Pilih kategori agar fokus mengisi tanpa perlu menggulir terlalu panjang.
              </p>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Filter kategori biaya"
            className="flex items-center gap-1.5 overflow-x-auto pb-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeFilter === 'all'}
              onClick={() => setActiveFilter('all')}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeFilter === 'all'
                  ? 'bg-[#7A1326] dark:bg-amber-500 text-amber-50 dark:text-[#28060D]'
                  : 'bg-[#F7EEDB] dark:bg-[#3A0A15] text-[#6E1223] dark:text-amber-200 hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C]'
              }`}
            >
              Semua Kategori
            </button>
            {CATEGORY_ORDER.map((cat) => {
              const count = (items[cat] || []).length;
              const isSelected = activeFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveFilter(cat)}
                  className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#7A1326] dark:bg-amber-500 text-amber-50 dark:text-[#28060D]'
                      : 'bg-[#F7EEDB] dark:bg-[#3A0A15] text-[#6E1223] dark:text-amber-200 hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C]'
                  }`}
                >
                  {CATEGORY_META[cat].shortTitle} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Category Panels */}
        {visibleCategories.map((cat) => {
          const meta = CATEGORY_META[cat];
          const list = items[cat] || [];
          const catSubtotal = sumCategoryItems(list);
          const presets = presetsMap[cat];

          return (
            <section
              key={cat}
              className="bg-[#FFFDF9] dark:bg-[#290810] rounded-2xl border border-amber-300/75 dark:border-amber-500/25 p-5 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-amber-200/70 dark:border-[#521623] pb-3.5">
                <div>
                  <h3 className="text-base font-bold text-[#4A0B17] dark:text-amber-50">
                    {meta.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-stone-600 dark:text-amber-100/70 mt-0.5">
                    {meta.subtitle}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-stone-500 dark:text-amber-200/70 block">
                    Subtotal
                  </span>
                  <span className="text-base font-extrabold text-[#7A1326] dark:text-amber-400 tabular-nums">
                    {formatRupiah(catSubtotal)}
                  </span>
                </div>
              </div>

              {list.length === 0 ? (
                <div className="py-6 px-4 rounded-xl border border-dashed border-amber-300/80 dark:border-[#5A1827] text-center space-y-2">
                  <p className="text-sm text-stone-600 dark:text-amber-100/70">
                    Belum ada rincian di {meta.shortTitle}.
                  </p>
                  <button
                    type="button"
                    onClick={() => onAddItem(cat)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-[#F7EEDB] dark:bg-[#3A0A15] text-[#7A1326] dark:text-amber-300 hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Tambah Item Pertama</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {list.map((item) => (
                    <BudgetItemRow
                      key={item.id}
                      category={cat}
                      item={item}
                      totalAllPax={totalAllPax}
                      onUpdateField={onUpdateField}
                      onRemove={onRemoveItem}
                    />
                  ))}
                </div>
              )}

              {/* Quick Add & Presets */}
              <div className="pt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onAddItem(cat)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold bg-[#7A1326] hover:bg-[#8E182E] dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-50 dark:text-[#28060D] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Tambah Baris</span>
                </button>

                {presets.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => onAddItem(cat, preset)}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium bg-[#F7EEDB] dark:bg-[#3A0A15] text-[#6E1223] dark:text-amber-200 hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    + {preset.name}
                  </button>
                ))}
              </div>
            </section>
          );
        })}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onPrevStep}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold bg-[#FFFDF9] hover:bg-[#F7EEDB] text-[#6E1223] border border-amber-300/80 dark:bg-[#290810] dark:hover:bg-[#3A0A15] dark:text-amber-200 dark:border-amber-500/35 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Kembali ke Info Trip</span>
          </button>

          <button
            type="button"
            onClick={onNextStep}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold bg-[#7A1326] hover:bg-[#8E182E] dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-50 dark:text-[#28060D] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ml-auto"
          >
            <span>Lanjut ke Daftar Rombongan</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }
);

BudgetItemsSection.displayName = 'BudgetItemsSection';
