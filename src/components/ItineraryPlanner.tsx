import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  MapPin,
  Plus,
  Trash2,
} from 'lucide-react';
import { ItineraryActivity } from '../types/trip';
import { addDaysToIsoDate, formatIndoDate, uid } from '../utils/tripUtils';
import { TimePickerField } from './TimePickerField';

interface ItineraryPlannerProps {
  tripDays: number;
  tripDate: string;
  itinerary: Record<number, ItineraryActivity[]>;
  onUpdateItinerary: (next: Record<number, ItineraryActivity[]>) => void;
  onShowToast: (msg: string) => void;
}

const QUICK_STOPS: { time: string; place: string; note: string }[] = [
  {
    time: '06:00',
    place: 'Kumpul & Berangkat',
    note: 'Absensi peserta & pembagian snack',
  },
  {
    time: '09:30',
    place: 'Kunjungan Objek Wisata',
    note: 'Eksplorasi lokasi & foto bersama',
  },
  {
    time: '12:30',
    place: 'Makan Siang & Ishoma',
    note: 'Resto lokal rombongan',
  },
  {
    time: '15:30',
    place: 'Check-in Hotel & Istirahat',
    note: 'Pembagian kunci kamar',
  },
  {
    time: '16:30',
    place: 'Belanja Pusat Oleh-Oleh',
    note: 'Oleh-oleh khas daerah tujuan',
  },
];

interface ItineraryRowProps {
  activity: ItineraryActivity;
  index: number;
  total: number;
  onChange: (id: string, field: keyof ItineraryActivity, val: string) => void;
  onMove: (index: number, delta: -1 | 1) => void;
  onRemove: (id: string) => void;
}

const ItineraryRow: React.FC<ItineraryRowProps> = React.memo(
  ({ activity, index, total, onChange, onMove, onRemove }) => {
    return (
      <div className="p-3.5 sm:p-4 rounded-xl bg-[#FDF7EC] dark:bg-[#1D050B] border border-amber-200/80 dark:border-[#521623] space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          {/* Time + Controls on mobile */}
          <div className="flex items-center justify-between sm:justify-start gap-2 shrink-0">
            <div className="w-36 sm:w-32">
              <TimePickerField
                compact
                value={activity.time}
                placeholder="08:00"
                ariaLabel="Pilih waktu kunjungan format 24 jam"
                onChange={(nextTime) => onChange(activity.id, 'time', nextTime)}
              />
            </div>

            {/* Mobile action buttons */}
            <div className="flex sm:hidden items-center gap-1">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => onMove(index, -1)}
                aria-label="Geser ke atas"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-stone-500 dark:text-amber-200/70 disabled:opacity-30 hover:bg-amber-100/70 dark:hover:bg-[#3A0B16] cursor-pointer disabled:cursor-default"
              >
                <ArrowUp className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={index === total - 1}
                onClick={() => onMove(index, 1)}
                aria-label="Geser ke bawah"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-stone-500 dark:text-amber-200/70 disabled:opacity-30 hover:bg-amber-100/70 dark:hover:bg-[#3A0B16] cursor-pointer disabled:cursor-default"
              >
                <ArrowDown className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onRemove(activity.id)}
                aria-label="Hapus jadwal"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Place / Activity */}
          <div className="flex-1 min-w-0 relative flex items-center">
            <MapPin
              className="w-4 h-4 text-[#7A1326] dark:text-amber-400 absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={activity.place}
              onChange={(e) => onChange(activity.id, 'place', e.target.value)}
              placeholder="Nama objek wisata / kegiatan..."
              aria-label="Nama objek wisata atau kegiatan"
              className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-lg border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-sm font-semibold text-stone-900 dark:text-amber-50 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 focus:border-[#7A1326] dark:focus:border-amber-400"
            />
          </div>

          {/* Desktop action buttons */}
          <div className="hidden sm:flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => onMove(index, -1)}
              aria-label="Geser ke atas"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-stone-500 dark:text-amber-200/70 disabled:opacity-30 hover:bg-amber-100/70 dark:hover:bg-[#3A0B16] cursor-pointer disabled:cursor-default"
            >
              <ArrowUp className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={index === total - 1}
              onClick={() => onMove(index, 1)}
              aria-label="Geser ke bawah"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-stone-500 dark:text-amber-200/70 disabled:opacity-30 hover:bg-amber-100/70 dark:hover:bg-[#3A0B16] cursor-pointer disabled:cursor-default"
            >
              <ArrowDown className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onRemove(activity.id)}
              aria-label="Hapus jadwal"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Optional Note */}
        <div>
          <input
            type="text"
            value={activity.note}
            onChange={(e) => onChange(activity.id, 'note', e.target.value)}
            placeholder="Catatan singkat (opsional, misal: durasi 2 jam / titik kumpul)"
            aria-label="Catatan jadwal"
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-amber-200/70 dark:border-[#521623] bg-white/90 dark:bg-[#140307]/80 text-xs sm:text-sm text-stone-700 dark:text-amber-100/85 placeholder:text-stone-400 dark:placeholder:text-amber-200/40 focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 focus:border-[#7A1326] dark:focus:border-amber-400"
          />
        </div>
      </div>
    );
  }
);

ItineraryRow.displayName = 'ItineraryRow';

export const ItineraryPlanner: React.FC<ItineraryPlannerProps> = React.memo(
  ({ tripDays, tripDate, itinerary, onUpdateItinerary, onShowToast }) => {
    const safeDays = Math.max(1, tripDays || 1);
    const [selectedDay, setSelectedDay] = useState<number>(1);

    useEffect(() => {
      if (selectedDay > safeDays) {
        setSelectedDay(safeDays);
      }
    }, [safeDays, selectedDay]);

    const dayList = itinerary[selectedDay] || [];

    const selectedDayDate = tripDate
      ? formatIndoDate(addDaysToIsoDate(tripDate, selectedDay - 1), 'full')
      : null;

    const addActivity = (preset?: { time: string; place: string; note: string }) => {
      const nextItem: ItineraryActivity = {
        id: uid(),
        time: preset?.time ?? '09:00',
        place: preset?.place ?? '',
        note: preset?.note ?? '',
      };
      onUpdateItinerary({
        ...itinerary,
        [selectedDay]: [...dayList, nextItem],
      });
      if (preset) {
        onShowToast(`"${preset.place}" ditambahkan ke Hari ${selectedDay}.`);
      }
    };

    const handleFieldChange = (
      id: string,
      field: keyof ItineraryActivity,
      val: string
    ) => {
      onUpdateItinerary({
        ...itinerary,
        [selectedDay]: dayList.map((act) =>
          act.id === id ? { ...act, [field]: val } : act
        ),
      });
    };

    const handleMove = (index: number, delta: -1 | 1) => {
      const target = index + delta;
      if (target < 0 || target >= dayList.length) return;
      const copy = [...dayList];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      onUpdateItinerary({
        ...itinerary,
        [selectedDay]: copy,
      });
    };

    const handleRemove = (id: string) => {
      onUpdateItinerary({
        ...itinerary,
        [selectedDay]: dayList.filter((act) => act.id !== id),
      });
    };

    const handleSortByTime = () => {
      const sorted = [...dayList].sort((a, b) =>
        (a.time || '99:99').localeCompare(b.time || '99:99')
      );
      onUpdateItinerary({
        ...itinerary,
        [selectedDay]: sorted,
      });
      onShowToast(`Jadwal Hari ${selectedDay} diurutkan berdasarkan jam.`);
    };

    return (
      <div className="space-y-5">
        {/* Day Selector Tabs */}
        <div className="space-y-2">
          <div
            role="tablist"
            aria-label="Pilih hari perjalanan"
            className="flex items-center gap-2 overflow-x-auto pb-1"
          >
            {Array.from({ length: safeDays }, (_, idx) => {
              const dayNum = idx + 1;
              const isSelected = selectedDay === dayNum;
              const count = (itinerary[dayNum] || []).length;
              const shortDate = tripDate
                ? formatIndoDate(addDaysToIsoDate(tripDate, idx), 'short')
                : null;

              return (
                <button
                  key={dayNum}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedDay(dayNum)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-left whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#7A1326] dark:bg-amber-500 text-amber-50 dark:text-[#28060D]'
                      : 'bg-[#F7EEDB] dark:bg-[#3A0A15] text-stone-700 dark:text-amber-100/80 hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C]'
                  }`}
                >
                  <span className="block text-xs sm:text-sm font-bold">
                    Hari {dayNum} · {count} agenda
                  </span>
                  {shortDate && (
                    <span
                      className={`block text-[11px] ${
                        isSelected
                          ? 'text-amber-200 dark:text-[#3B0812]'
                          : 'text-stone-500 dark:text-amber-200/65'
                      }`}
                    >
                      {shortDate}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <p className="text-xs sm:text-sm text-stone-600 dark:text-amber-100/75">
              {selectedDayDate ? (
                <>
                  Jadwal <strong className="text-[#5C0E1D] dark:text-amber-200">Hari {selectedDay}</strong> · {selectedDayDate}
                </>
              ) : (
                <>
                  Susun urutan kunjungan objek wisata untuk <strong className="text-[#5C0E1D] dark:text-amber-200">Hari {selectedDay}</strong>
                </>
              )}
            </p>

            {dayList.length > 1 && (
              <button
                type="button"
                onClick={handleSortByTime}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold bg-[#F7EEDB] dark:bg-[#3A0A15] text-[#6E1223] dark:text-amber-200 hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Urutkan Jam</span>
              </button>
            )}
          </div>
        </div>

        {/* Activity Rows */}
        {dayList.length === 0 ? (
          <div className="py-8 px-4 rounded-xl border border-dashed border-amber-300 dark:border-[#631D2D] text-center space-y-3">
            <p className="text-sm text-stone-500 dark:text-amber-200/70">
              Belum ada jadwal kunjungan di Hari {selectedDay}.
            </p>
            <button
              type="button"
              onClick={() => addActivity()}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold bg-[#7A1326] hover:bg-[#8E182E] dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-50 dark:text-[#28060D] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Tambah Jadwal Pertama</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {dayList.map((act, idx) => (
              <ItineraryRow
                key={act.id}
                activity={act}
                index={idx}
                total={dayList.length}
                onChange={handleFieldChange}
                onMove={handleMove}
                onRemove={handleRemove}
              />
            ))}
          </div>
        )}

        {/* Add & Quick Presets */}
        <div className="pt-1 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => addActivity()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold bg-[#7A1326] hover:bg-[#8E182E] dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-50 dark:text-[#28060D] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Tambah Jadwal</span>
          </button>

          {QUICK_STOPS.map((preset) => (
            <button
              key={preset.place}
              type="button"
              onClick={() => addActivity(preset)}
              className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium bg-[#F7EEDB] dark:bg-[#3A0A15] text-[#6E1223] dark:text-amber-200 hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] transition-colors cursor-pointer whitespace-nowrap"
            >
              + {preset.place}
            </button>
          ))}
        </div>
      </div>
    );
  }
);

ItineraryPlanner.displayName = 'ItineraryPlanner';
