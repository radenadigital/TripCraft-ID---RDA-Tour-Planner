import React, { useCallback, useRef, useState } from 'react';
import { List, ListOrdered } from 'lucide-react';

interface NotesEditorProps {
  id: string;
  label: string;
  value: string;
  placeholder?: string;
  onChange: (nextValue: string) => void;
}

const BULLET_PREFIX_RE = /^\s*(?:[•\-*])\s+/;
const NUMBER_PREFIX_RE = /^\s*\d+\.\s+/;

type LineFormat = 'none' | 'bullet' | 'number';

function detectLineFormat(line: string): LineFormat {
  if (BULLET_PREFIX_RE.test(line)) return 'bullet';
  if (NUMBER_PREFIX_RE.test(line)) return 'number';
  return 'none';
}

function stripListPrefix(line: string): string {
  return line.replace(BULLET_PREFIX_RE, '').replace(NUMBER_PREFIX_RE, '');
}

function renumberConsecutiveLines(lines: string[], startIndex: number): string[] {
  const result = [...lines];
  // Find contiguous numbered block containing or starting near startIndex
  let idx = startIndex;
  while (idx > 0 && NUMBER_PREFIX_RE.test(result[idx - 1])) {
    idx--;
  }
  let num = 1;
  while (idx < result.length && NUMBER_PREFIX_RE.test(result[idx])) {
    result[idx] = `${num}. ${stripListPrefix(result[idx])}`;
    num++;
    idx++;
  }
  return result;
}

export const NotesEditor: React.FC<NotesEditorProps> = React.memo(
  ({ id, label, value, placeholder, onChange }) => {
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const [activeFormat, setActiveFormat] = useState<LineFormat>('none');

    const syncActiveFormatFromCursor = useCallback(() => {
      const el = textareaRef.current;
      if (!el) return;
      const pos = el.selectionStart ?? 0;
      const lineStart = value.lastIndexOf('\n', Math.max(0, pos - 1)) + 1;
      const nextNewline = value.indexOf('\n', pos);
      const lineEnd = nextNewline === -1 ? value.length : nextNewline;
      const currentLine = value.slice(lineStart, lineEnd);
      setActiveFormat(detectLineFormat(currentLine));
    }, [value]);

    const applyListMode = (mode: 'bullet' | 'number') => {
      const el = textareaRef.current;
      const text = value || '';

      if (!text.trim()) {
        const prefix = mode === 'bullet' ? '• ' : '1. ';
        onChange(prefix);
        setActiveFormat(mode);
        requestAnimationFrame(() => {
          if (textareaRef.current) {
            textareaRef.current.focus();
            textareaRef.current.setSelectionRange(prefix.length, prefix.length);
          }
        });
        return;
      }

      const selStart = el?.selectionStart ?? text.length;
      const selEnd = el?.selectionEnd ?? text.length;

      const lines = text.split('\n');
      let charOffset = 0;
      let firstLineIdx = 0;
      let lastLineIdx = lines.length - 1;

      for (let i = 0; i < lines.length; i++) {
        const lineLen = lines[i].length;
        const lineEnd = charOffset + lineLen;
        if (selStart >= charOffset && selStart <= lineEnd) {
          firstLineIdx = i;
        }
        if (selEnd >= charOffset && selEnd <= lineEnd) {
          lastLineIdx = i;
          break;
        }
        charOffset = lineEnd + 1;
      }

      if (lastLineIdx < firstLineIdx) {
        lastLineIdx = firstLineIdx;
      }

      const targetLines = lines.slice(firstLineIdx, lastLineIdx + 1);
      const allAlreadyInMode = targetLines.every(
        (line) => detectLineFormat(line) === mode
      );

      let nextLines = [...lines];
      if (allAlreadyInMode) {
        // Toggle off formatting on selected lines
        for (let i = firstLineIdx; i <= lastLineIdx; i++) {
          nextLines[i] = stripListPrefix(nextLines[i]);
        }
        setActiveFormat('none');
      } else if (mode === 'bullet') {
        for (let i = firstLineIdx; i <= lastLineIdx; i++) {
          nextLines[i] = `• ${stripListPrefix(nextLines[i])}`;
        }
        setActiveFormat('bullet');
      } else {
        // Determine starting number if previous line is already numbered
        let startNum = 1;
        if (firstLineIdx > 0 && NUMBER_PREFIX_RE.test(nextLines[firstLineIdx - 1])) {
          const prevMatch = nextLines[firstLineIdx - 1].match(/^\s*(\d+)\./);
          if (prevMatch) {
            startNum = Number(prevMatch[1]) + 1;
          }
        }
        for (let i = firstLineIdx; i <= lastLineIdx; i++) {
          nextLines[i] = `${startNum + (i - firstLineIdx)}. ${stripListPrefix(nextLines[i])}`;
        }
        nextLines = renumberConsecutiveLines(nextLines, firstLineIdx);
        setActiveFormat('number');
      }

      const nextValue = nextLines.join('\n');
      onChange(nextValue);

      // Place cursor at end of the last affected line
      let cursorTarget = 0;
      for (let i = 0; i <= lastLineIdx; i++) {
        cursorTarget += nextLines[i].length;
        if (i < lastLineIdx) cursorTarget += 1;
      }

      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.focus();
          textareaRef.current.setSelectionRange(cursorTarget, cursorTarget);
        }
      });
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key !== 'Enter' || e.shiftKey) return;

      const el = e.currentTarget;
      const selStart = el.selectionStart ?? 0;
      const selEnd = el.selectionEnd ?? 0;
      if (selStart !== selEnd) return;

      const lineStart = value.lastIndexOf('\n', Math.max(0, selStart - 1)) + 1;
      const nextNewline = value.indexOf('\n', selStart);
      const lineEnd = nextNewline === -1 ? value.length : nextNewline;
      const currentLine = value.slice(lineStart, lineEnd);

      const bulletMatch = currentLine.match(/^(\s*[•\-*]\s+)(.*)$/);
      if (bulletMatch) {
        e.preventDefault();
        const afterCursorInLine = value.slice(selStart, lineEnd);
        const beforeCursorInLine = value.slice(lineStart, selStart);
        const contentWithoutPrefix = stripListPrefix(currentLine).trim();

        // Empty bullet item -> exit list mode
        if (!contentWithoutPrefix) {
          const nextVal = value.slice(0, lineStart) + value.slice(lineEnd);
          onChange(nextVal);
          setActiveFormat('none');
          requestAnimationFrame(() => {
            el.setSelectionRange(lineStart, lineStart);
          });
          return;
        }

        const prefix = '• ';
        const nextVal =
          value.slice(0, lineStart) +
          beforeCursorInLine +
          '\n' +
          prefix +
          afterCursorInLine +
          value.slice(lineEnd);
        const nextCursor = selStart + 1 + prefix.length;
        onChange(nextVal);
        setActiveFormat('bullet');
        requestAnimationFrame(() => {
          el.setSelectionRange(nextCursor, nextCursor);
        });
        return;
      }

      const numMatch = currentLine.match(/^\s*(\d+)\.\s+(.*)$/);
      if (numMatch) {
        e.preventDefault();
        const currentNum = Number(numMatch[1]);
        const contentWithoutPrefix = stripListPrefix(currentLine).trim();

        // Empty numbered item -> exit list mode
        if (!contentWithoutPrefix) {
          const nextVal = value.slice(0, lineStart) + value.slice(lineEnd);
          onChange(nextVal);
          setActiveFormat('none');
          requestAnimationFrame(() => {
            el.setSelectionRange(lineStart, lineStart);
          });
          return;
        }

        const nextPrefix = `${currentNum + 1}. `;
        const beforePart = value.slice(0, selStart);
        const afterPart = value.slice(selStart);
        const rawNext = `${beforePart}\n${nextPrefix}${afterPart}`;

        // Renumber any subsequent consecutive numbered lines
        const allLines = rawNext.split('\n');
        const insertedLineIdx = beforePart.split('\n').length;
        const renumbered = renumberConsecutiveLines(allLines, insertedLineIdx);
        const nextVal = renumbered.join('\n');
        const nextCursor = selStart + 1 + nextPrefix.length;

        onChange(nextVal);
        setActiveFormat('number');
        requestAnimationFrame(() => {
          el.setSelectionRange(nextCursor, nextCursor);
        });
      }
    };

    return (
      <div>
        <label
          htmlFor={id}
          className="block text-xs font-semibold text-stone-700 dark:text-amber-100/90 mb-1.5"
        >
          {label}
        </label>

        <div className="rounded-xl border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] focus-within:ring-2 focus-within:ring-[#7A1326]/25 dark:focus-within:ring-amber-400/25 focus-within:border-[#7A1326] dark:focus-within:border-amber-400 overflow-hidden transition-colors">
          {/* Formatting Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 bg-[#FDF7EC] dark:bg-[#1D050B] border-b border-amber-200/80 dark:border-[#521623]">
            <div className="flex items-center gap-1" role="toolbar" aria-label="Format daftar catatan">
              <button
                type="button"
                onClick={() => applyListMode('bullet')}
                aria-pressed={activeFormat === 'bullet'}
                title="Daftar Poin (Bullet)"
                className={`min-h-[36px] px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  activeFormat === 'bullet'
                    ? 'bg-[#7A1326] text-amber-50 dark:bg-amber-500 dark:text-[#28060D]'
                    : 'text-[#6E1223] dark:text-amber-200 hover:bg-[#EFE1C4] dark:hover:bg-[#3A0A15]'
                }`}
              >
                <List className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Bullet (•)</span>
              </button>

              <button
                type="button"
                onClick={() => applyListMode('number')}
                aria-pressed={activeFormat === 'number'}
                title="Daftar Bernomor (Numbering)"
                className={`min-h-[36px] px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  activeFormat === 'number'
                    ? 'bg-[#7A1326] text-amber-50 dark:bg-amber-500 dark:text-[#28060D]'
                    : 'text-[#6E1223] dark:text-amber-200 hover:bg-[#EFE1C4] dark:hover:bg-[#3A0A15]'
                }`}
              >
                <ListOrdered className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Numbering (1. 2.)</span>
              </button>
            </div>

            <span className="hidden sm:inline text-[11px] text-stone-500 dark:text-amber-200/60">
              Tekan Enter untuk melanjutkan daftar
            </span>
          </div>

          <textarea
            ref={textareaRef}
            id={id}
            rows={4}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            onKeyUp={syncActiveFormatFromCursor}
            onClick={syncActiveFormatFromCursor}
            onFocus={syncActiveFormatFromCursor}
            placeholder={placeholder}
            className="w-full px-3.5 py-2.5 bg-transparent text-sm leading-relaxed text-stone-800 dark:text-amber-50 placeholder:text-stone-400 dark:placeholder:text-amber-200/40 focus:outline-none resize-y min-h-[104px]"
          />
        </div>
      </div>
    );
  }
);

NotesEditor.displayName = 'NotesEditor';
