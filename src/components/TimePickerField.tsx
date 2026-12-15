import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Clock, X } from 'lucide-react';

interface TimePickerFieldProps {
  id?: string;
  label?: string;
  value: string;
  placeholder?: string;
  ariaLabel?: string;
  compact?: boolean;
  alignPopover?: 'left' | 'right';
  allowClear?: boolean;
  helperText?: string;
  onChange: (nextTime: string) => void;
}

const HOURS_24 = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES_STEP_5 = Array.from({ length: 12 }, (_, i) =>
  String(i * 5).padStart(2, '0')
);
const QUICK_MINUTES = ['00', '15', '30', '45'];

function parseTime24(val: string): { hour: string; minute: string } | null {
  if (!val) return null;
  const match = val.trim().match(/^(\d{1,2})[:.](\d{2})$/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return {
    hour: String(h).padStart(2, '0'),
    minute: String(m).padStart(2, '0'),
  };
}

export const TimePickerField: React.FC<TimePickerFieldProps> = React.memo(
  ({
    id,
    label,
    value,
    placeholder = 'Pilih jam',
    ariaLabel,
    compact = false,
    alignPopover = 'left',
    allowClear = true,
    helperText,
    onChange,
  }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const hourListRef = useRef<HTMLDivElement>(null);
    const minuteListRef = useRef<HTMLDivElement>(null);
    const [isOpen, setIsOpen] = useState(false);

    const parsed = useMemo(() => parseTime24(value), [value]);
    const activeHour = parsed?.hour ?? '08';
    const activeMinute = parsed?.minute ?? '00';
    const nearestMinuteStep5 = useMemo(() => {
      const m = Number(activeMinute);
      const snapped = (Math.round(m / 5) * 5) % 60;
      return String(snapped).padStart(2, '0');
    }, [activeMinute]);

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

    // Scroll active hour & minute cleanly inside their own containers without scrolling page
    useEffect(() => {
      if (!isOpen) return;
      requestAnimationFrame(() => {
        const scrollContainerToSelected = (
          listEl: HTMLDivElement | null,
          selectedAttr: string
        ) => {
          if (!listEl) return;
          const target = listEl.querySelector<HTMLElement>(selectedAttr);
          if (!target) return;
          const topOffset =
            target.offsetTop - listEl.clientHeight / 2 + target.clientHeight / 2;
          listEl.scrollTop = Math.max(0, topOffset);
        };

        scrollContainerToSelected(
          hourListRef.current,
          `[data-hour="${activeHour}"]`
        );
        scrollContainerToSelected(
          minuteListRef.current,
          `[data-minute="${nearestMinuteStep5}"]`
        );
      });
    }, [isOpen, activeHour, nearestMinuteStep5]);

    const handleSelectHour = (h: string) => {
      onChange(`${h}:${nearestMinuteStep5}`);
    };

    const handleSelectMinute = (m: string) => {
      onChange(`${activeHour}:${m}`);
    };

    const displayValue = parsed ? `${parsed.hour}:${parsed.minute}` : '';

    return (
      <div ref={containerRef} className="relative">
        {label && (
          <label
            htmlFor={id}
            className="block text-xs font-semibold text-stone-700 dark:text-amber-100/90 mb-1.5"
          >
            {label}
          </label>
        )}

        <button
          id={id}
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label={ariaLabel || label || 'Pilih waktu format 24 jam'}
          aria-expanded={isOpen}
          aria-haspopup="dialog"
          className={`w-full flex items-center justify-between gap-2 rounded-xl border transition-colors cursor-pointer ${
            compact ? 'min-h-[42px] px-3 py-2' : 'min-h-[44px] px-3.5 py-2.5'
          } ${
            isOpen
              ? 'border-[#7A1326] dark:border-amber-400 ring-2 ring-[#7A1326]/25 dark:ring-amber-400/25 bg-white dark:bg-[#140307]'
              : 'border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] hover:border-amber-300 dark:hover:border-amber-500/45'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <Clock
              className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0"
              aria-hidden="true"
            />
            {displayValue ? (
              <span className="text-sm font-bold text-stone-900 dark:text-amber-50 tabular-nums whitespace-nowrap">
                {displayValue}
              </span>
            ) : (
              <span className="text-sm text-stone-400 dark:text-amber-200/40 whitespace-nowrap">
                {placeholder}
              </span>
            )}
          </span>

          <ChevronDown
            className={`w-4 h-4 text-[#7A1326] dark:text-amber-300 shrink-0 transition-transform duration-150 ${
              isOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {helperText && (
          <p className="text-xs text-stone-500 dark:text-amber-200/70 mt-1.5 truncate">
            {helperText}
          </p>
        )}

        {/* 24-Hour Time Picker Dropdown */}
        {isOpen && (
          <div
            role="dialog"
            aria-label="Pemilih waktu 24 jam"
            className={`absolute z-40 top-full mt-1.5 w-[min(272px,calc(100vw-2.5rem))] rounded-2xl bg-[#FFFDF9] dark:bg-[#290810] border border-amber-300 dark:border-amber-500/35 shadow-2xl p-3 space-y-2.5 ${
              alignPopover === 'right' ? 'left-0 sm:left-auto sm:right-0' : 'left-0'
            }`}
          >
            {/* Header Preview */}
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-amber-200/70 dark:border-[#521623]">
              <div className="flex items-baseline gap-1.5">
                <span className="text-xs font-semibold text-stone-600 dark:text-amber-200/75">
                  Format 24 Jam
                </span>
                <span className="text-sm font-extrabold text-[#7A1326] dark:text-amber-300 tabular-nums">
                  {activeHour}:{activeMinute}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Tutup pemilih waktu"
                className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-stone-500 dark:text-amber-200/70 hover:bg-[#F7EEDB] dark:hover:bg-[#3A0A15] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Quick Minute Presets */}
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-semibold text-stone-500 dark:text-amber-200/70">
                Menit cepat:
              </span>
              <div className="flex items-center gap-1">
                {QUICK_MINUTES.map((qm) => {
                  const isActive = parsed ? activeMinute === qm : false;
                  return (
                    <button
                      key={qm}
                      type="button"
                      onClick={() => handleSelectMinute(qm)}
                      className={`min-h-[28px] px-2 rounded-md text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#7A1326] dark:bg-amber-500 text-amber-50 dark:text-[#28060D]'
                          : 'bg-[#F7EEDB] dark:bg-[#3A0A15] text-[#6E1223] dark:text-amber-200 hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C]'
                      }`}
                    >
                      :{qm}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dual Scroll Columns: Hours (00-23) & Minutes (00-59) */}
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <div className="text-center text-[11px] font-bold text-stone-500 dark:text-amber-200/75">
                  Jam (00–23)
                </div>
                <div
                  ref={hourListRef}
                  role="listbox"
                  aria-label="Pilih jam 00 sampai 23"
                  className="h-44 overflow-y-auto rounded-xl border border-amber-200/80 dark:border-[#521623] bg-[#FDF7EC] dark:bg-[#140307] p-1 space-y-0.5"
                >
                  {HOURS_24.map((h) => {
                    const selected = activeHour === h && Boolean(parsed || value === '');
                    const isExactSelected = parsed?.hour === h;
                    return (
                      <button
                        key={h}
                        type="button"
                        data-hour={h}
                        role="option"
                        aria-selected={isExactSelected}
                        onClick={() => handleSelectHour(h)}
                        className={`w-full min-h-[34px] rounded-lg text-xs sm:text-sm font-bold tabular-nums transition-colors cursor-pointer ${
                          isExactSelected
                            ? 'bg-[#7A1326] dark:bg-amber-500 text-amber-50 dark:text-[#28060D]'
                            : selected
                              ? 'bg-amber-200/70 dark:bg-[#3A0A15] text-[#6E1223] dark:text-amber-200'
                              : 'text-stone-700 dark:text-amber-100/85 hover:bg-[#EFE1C4]/70 dark:hover:bg-[#2E0710]'
                        }`}
                      >
                        {h}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-center text-[11px] font-bold text-stone-500 dark:text-amber-200/75">
                  Menit (00–55)
                </div>
                <div
                  ref={minuteListRef}
                  role="listbox"
                  aria-label="Pilih menit kelipatan 5 dari 00 sampai 55"
                  className="h-44 overflow-y-auto rounded-xl border border-amber-200/80 dark:border-[#521623] bg-[#FDF7EC] dark:bg-[#140307] p-1 space-y-0.5"
                >
                  {MINUTES_STEP_5.map((m) => {
                    const isExactSelected = parsed?.minute === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        data-minute={m}
                        role="option"
                        aria-selected={isExactSelected}
                        onClick={() => handleSelectMinute(m)}
                        className={`w-full min-h-[34px] rounded-lg text-xs sm:text-sm font-bold tabular-nums transition-colors cursor-pointer ${
                          isExactSelected
                            ? 'bg-[#7A1326] dark:bg-amber-500 text-amber-50 dark:text-[#28060D]'
                            : 'text-stone-700 dark:text-amber-100/85 hover:bg-[#EFE1C4]/70 dark:hover:bg-[#2E0710]'
                        }`}
                      >
                        {m}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="pt-1.5 border-t border-amber-200/70 dark:border-[#521623] flex items-center justify-between gap-2">
              {allowClear && displayValue ? (
                <button
                  type="button"
                  onClick={() => {
                    onChange('');
                    setIsOpen(false);
                  }}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors cursor-pointer"
                >
                  Hapus
                </button>
              ) : (
                <span />
              )}

              <button
                type="button"
                onClick={() => {
                  if (!parsed) {
                    onChange(`${activeHour}:${nearestMinuteStep5}`);
                  }
                  setIsOpen(false);
                }}
                className="min-h-[34px] px-3.5 py-1 rounded-lg text-xs font-semibold bg-[#7A1326] hover:bg-[#8E182E] dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-50 dark:text-[#28060D] transition-colors cursor-pointer"
              >
                Selesai
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }
);

TimePickerField.displayName = 'TimePickerField';
