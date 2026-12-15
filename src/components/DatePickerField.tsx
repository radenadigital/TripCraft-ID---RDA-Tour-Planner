import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { formatIndoDate, parseIndoDateToIso } from '../utils/tripUtils';

const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const WEEKDAYS_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function toIsoDate(year: number, monthIdx: number, day: number): string {
  return `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function parseIsoParts(iso: string): { year: number; monthIdx: number; day: number } | null {
  if (!iso) return null;
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(year, monthIdx, day);
  if (
    Number.isNaN(d.getTime()) ||
    d.getFullYear() !== year ||
    d.getMonth() !== monthIdx ||
    d.getDate() !== day
  ) {
    return null;
  }
  return { year, monthIdx, day };
}

function getTodayIso(): string {
  const now = new Date();
  return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
}

interface DatePickerFieldProps {
  id: string;
  label: string;
  value: string;
  minDate?: string;
  rangeStart?: string;
  rangeEnd?: string;
  alignPopover?: 'left' | 'right';
  calendarAriaLabel: string;
  onSelectIso: (iso: string) => void;
  onClear: () => void;
  onInvalidInput: () => void;
}

export const DatePickerField: React.FC<DatePickerFieldProps> = React.memo(
  ({
    id,
    label,
    value,
    minDate,
    rangeStart,
    rangeEnd,
    alignPopover = 'left',
    calendarAriaLabel,
    onSelectIso,
    onClear,
    onInvalidInput,
  }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [isOpen, setIsOpen] = useState(false);

    const [textValue, setTextValue] = useState(() =>
      value ? formatIndoDate(value, 'numeric') : ''
    );

    useEffect(() => {
      setTextValue(value ? formatIndoDate(value, 'numeric') : '');
    }, [value]);

    const todayIso = useMemo(() => getTodayIso(), []);

    const initialView = useMemo(() => {
      const parsed = parseIsoParts(value) ?? parseIsoParts(minDate || '') ?? parseIsoParts(todayIso)!;
      return { year: parsed.year, monthIdx: parsed.monthIdx };
    }, [value, minDate, todayIso]);

    const [viewYear, setViewYear] = useState(initialView.year);
    const [viewMonthIdx, setViewMonthIdx] = useState(initialView.monthIdx);

    useEffect(() => {
      if (isOpen) {
        const parsed =
          parseIsoParts(value) ?? parseIsoParts(minDate || '') ?? parseIsoParts(todayIso)!;
        setViewYear(parsed.year);
        setViewMonthIdx(parsed.monthIdx);
      }
    }, [isOpen, value, minDate, todayIso]);

    useEffect(() => {
      if (!isOpen) return;

      const handlePointerDown = (event: PointerEvent) => {
        if (
          containerRef.current &&
          !containerRef.current.contains(event.target as Node)
        ) {
          setIsOpen(false);
        }
      };

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          setIsOpen(false);
        }
      };

      document.addEventListener('pointerdown', handlePointerDown);
      document.addEventListener('keydown', handleKeyDown);
      return () => {
        document.removeEventListener('pointerdown', handlePointerDown);
        document.removeEventListener('keydown', handleKeyDown);
      };
    }, [isOpen]);

    const handleTextInput = (raw: string) => {
      const digits = raw.replace(/\D/g, '').slice(0, 8);
      let formatted = digits;
      if (digits.length > 4) {
        formatted = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
      } else if (digits.length > 2) {
        formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`;
      }

      setTextValue(formatted);

      if (formatted.length === 10) {
        const iso = parseIndoDateToIso(formatted);
        if (iso) {
          onSelectIso(iso);
        }
      } else if (formatted.length === 0) {
        onClear();
      }
    };

    const handleTextBlur = () => {
      const trimmed = textValue.trim();
      if (!trimmed) {
        onClear();
        return;
      }
      const iso = parseIndoDateToIso(trimmed);
      if (iso) {
        onSelectIso(iso);
      } else {
        onInvalidInput();
        setTextValue(value ? formatIndoDate(value, 'numeric') : '');
      }
    };

    const handlePrevMonth = () => {
      if (viewMonthIdx === 0) {
        setViewMonthIdx(11);
        setViewYear((y) => Math.max(2000, y - 1));
      } else {
        setViewMonthIdx((m) => m - 1);
      }
    };

    const handleNextMonth = () => {
      if (viewMonthIdx === 11) {
        setViewMonthIdx(0);
        setViewYear((y) => Math.min(2050, y + 1));
      } else {
        setViewMonthIdx((m) => m + 1);
      }
    };

    const calendarCells = useMemo(() => {
      const firstDayWeekday = new Date(viewYear, viewMonthIdx, 1).getDay();
      const daysInMonth = new Date(viewYear, viewMonthIdx + 1, 0).getDate();
      const cells: (number | null)[] = [];

      for (let i = 0; i < firstDayWeekday; i++) {
        cells.push(null);
      }
      for (let day = 1; day <= daysInMonth; day++) {
        cells.push(day);
      }
      while (cells.length % 7 !== 0) {
        cells.push(null);
      }
      return cells;
    }, [viewYear, viewMonthIdx]);

    const yearOptions = useMemo(() => {
      const currentYear = new Date().getFullYear();
      const minY = Math.min(currentYear - 2, viewYear);
      const maxY = Math.max(currentYear + 8, viewYear);
      const list: number[] = [];
      for (let y = minY; y <= maxY; y++) {
        list.push(y);
      }
      return list;
    }, [viewYear]);

    const handleSelectToday = () => {
      if (minDate && todayIso < minDate) {
        onSelectIso(minDate);
      } else {
        onSelectIso(todayIso);
      }
      setIsOpen(false);
    };

    return (
      <div ref={containerRef} className="relative">
        <label
          htmlFor={id}
          className="block text-xs font-semibold text-stone-700 dark:text-amber-100/90 mb-1.5"
        >
          {label}
        </label>

        <div className="relative flex items-center">
          <input
            id={id}
            type="text"
            inputMode="numeric"
            maxLength={10}
            value={textValue}
            placeholder="DD/MM/YYYY"
            onChange={(e) => handleTextInput(e.target.value)}
            onBlur={handleTextBlur}
            className="w-full min-h-[44px] pl-3.5 pr-11 py-2.5 rounded-xl border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-sm font-semibold text-stone-900 dark:text-amber-50 tabular-nums placeholder:font-normal placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 focus:border-[#7A1326] dark:focus:border-amber-400 transition-colors"
          />
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-label={calendarAriaLabel}
            aria-expanded={isOpen}
            aria-haspopup="dialog"
            className={`absolute right-0.5 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
              isOpen
                ? 'bg-[#7A1326] text-amber-50 dark:bg-amber-500 dark:text-[#28060D]'
                : 'text-[#7A1326] dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-[#3A0B16]'
            }`}
          >
            <Calendar className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p className="text-xs text-stone-500 dark:text-amber-200/70 mt-1.5 truncate">
          {value ? formatIndoDate(value, 'full') : 'Format: DD/MM/YYYY'}
        </p>

        {/* Interactive Calendar Popover */}
        {isOpen && (
          <div
            role="dialog"
            aria-label={`Kalender ${label}`}
            className={`absolute z-40 top-[76px] w-[min(320px,calc(100vw-2.5rem))] sm:w-[308px] rounded-2xl bg-[#FFFDF9] dark:bg-[#290810] border border-amber-300 dark:border-amber-500/35 shadow-2xl p-3.5 space-y-3 ${
              alignPopover === 'right' ? 'left-0 sm:left-auto sm:right-0' : 'left-0'
            }`}
          >
            {/* Calendar Header: Prev / Month + Year / Next */}
            <div className="flex items-center justify-between gap-1.5">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Bulan sebelumnya"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[#F7EEDB] dark:bg-[#3A0A15] text-[#6E1223] dark:text-amber-200 hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] transition-colors cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>

              <div className="flex items-center gap-1 flex-1 min-w-0 justify-center">
                <select
                  aria-label="Pilih bulan"
                  value={viewMonthIdx}
                  onChange={(e) => setViewMonthIdx(Number(e.target.value))}
                  className="min-h-[36px] px-2 py-1 rounded-lg border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-xs font-bold text-[#4A0B17] dark:text-amber-100 focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 cursor-pointer"
                >
                  {MONTH_NAMES_ID.map((mName, idx) => (
                    <option key={mName} value={idx}>
                      {mName}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Pilih tahun"
                  value={viewYear}
                  onChange={(e) => setViewYear(Number(e.target.value))}
                  className="min-h-[36px] px-2 py-1 rounded-lg border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-xs font-bold text-[#4A0B17] dark:text-amber-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 cursor-pointer"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Bulan berikutnya"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[#F7EEDB] dark:bg-[#3A0A15] text-[#6E1223] dark:text-amber-200 hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] transition-colors cursor-pointer shrink-0"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Weekday Headers */}
            <div className="grid grid-cols-7 gap-1 text-center">
              {WEEKDAYS_ID.map((dayName, idx) => (
                <div
                  key={dayName}
                  className={`py-1 text-[11px] font-bold ${
                    idx === 0
                      ? 'text-[#9E1B32] dark:text-rose-400'
                      : 'text-stone-500 dark:text-amber-200/70'
                  }`}
                >
                  {dayName}
                </div>
              ))}
            </div>

            {/* Day Grid */}
            <div className="grid grid-cols-7 gap-1">
              {calendarCells.map((dayNum, idx) => {
                if (dayNum === null) {
                  return <div key={`empty-${idx}`} className="h-9" />;
                }

                const cellIso = toIsoDate(viewYear, viewMonthIdx, dayNum);
                const isSelected = value === cellIso;
                const isToday = todayIso === cellIso;
                const isDisabled = Boolean(minDate && cellIso < minDate);
                const isRangeEdge =
                  !isSelected &&
                  ((Boolean(rangeStart) && cellIso === rangeStart) ||
                    (Boolean(rangeEnd) && cellIso === rangeEnd));
                const isInRange =
                  Boolean(rangeStart && rangeEnd) &&
                  cellIso > (rangeStart as string) &&
                  cellIso < (rangeEnd as string);

                return (
                  <button
                    key={cellIso}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => {
                      onSelectIso(cellIso);
                      setIsOpen(false);
                    }}
                    aria-label={formatIndoDate(cellIso, 'full')}
                    aria-pressed={isSelected}
                    className={`relative h-9 rounded-lg text-xs font-semibold tabular-nums transition-colors flex items-center justify-center ${
                      isDisabled
                        ? 'text-stone-300 dark:text-amber-100/20 cursor-not-allowed'
                        : isSelected
                          ? 'bg-[#7A1326] dark:bg-amber-500 text-amber-50 dark:text-[#28060D] font-extrabold shadow-xs cursor-pointer'
                          : isRangeEdge
                            ? 'bg-amber-200/80 dark:bg-amber-500/30 text-[#6E1223] dark:text-amber-200 ring-1 ring-[#7A1326]/40 dark:ring-amber-400/50 cursor-pointer'
                            : isInRange
                              ? 'bg-amber-100/80 dark:bg-amber-500/15 text-[#6E1223] dark:text-amber-100 hover:bg-amber-200/80 dark:hover:bg-amber-500/30 cursor-pointer'
                              : isToday
                                ? 'bg-[#FDF7EC] dark:bg-[#3A0A15] text-[#7A1326] dark:text-amber-300 ring-1 ring-amber-400 dark:ring-amber-500/50 hover:bg-amber-100 dark:hover:bg-[#4B0E1C] cursor-pointer'
                                : 'text-stone-800 dark:text-amber-50 hover:bg-[#F7EEDB] dark:hover:bg-[#3A0A15] cursor-pointer'
                    }`}
                  >
                    <span>{dayNum}</span>
                  </button>
                );
              })}
            </div>

            {/* Footer Controls */}
            <div className="pt-2 border-t border-amber-200/70 dark:border-[#521623] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleSelectToday}
                className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F7EEDB] dark:bg-[#3A0A15] text-[#6E1223] dark:text-amber-200 hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] transition-colors cursor-pointer"
              >
                Hari Ini
              </button>

              <div className="flex items-center gap-1.5">
                {value && (
                  <button
                    type="button"
                    onClick={() => {
                      onClear();
                      setIsOpen(false);
                    }}
                    className="min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors cursor-pointer"
                  >
                    Hapus
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Tutup kalender"
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-stone-500 dark:text-amber-200/70 hover:bg-[#F7EEDB] dark:hover:bg-[#3A0A15] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
);

DatePickerField.displayName = 'DatePickerField';
