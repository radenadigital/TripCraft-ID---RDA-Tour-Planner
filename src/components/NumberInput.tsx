import React, { useEffect, useState } from 'react';

interface NumberInputProps {
  id?: string;
  value: number;
  min?: number;
  step?: number | 'any';
  allowDecimal?: boolean;
  placeholder?: string;
  className?: string;
  onValueChange: (val: number) => void;
}

export const NumberInput: React.FC<NumberInputProps> = React.memo(
  ({
    id,
    value,
    min = 0,
    step,
    allowDecimal = false,
    placeholder = '0',
    className = '',
    onValueChange,
  }) => {
    const [text, setText] = useState<string>(() => String(value));
    const [focused, setFocused] = useState(false);

    useEffect(() => {
      if (!focused) {
        setText(String(value));
      }
    }, [value, focused]);

    return (
      <input
        id={id}
        type="number"
        inputMode={allowDecimal ? 'decimal' : 'numeric'}
        min={min}
        step={step}
        placeholder={placeholder}
        value={text}
        onFocus={(e) => {
          setFocused(true);
          e.target.select();
        }}
        onChange={(e) => {
          const raw = e.target.value;
          setText(raw);
          if (raw === '') {
            onValueChange(min);
            return;
          }
          const parsed = allowDecimal ? parseFloat(raw) : parseInt(raw, 10);
          if (!Number.isNaN(parsed)) {
            onValueChange(Math.max(min, parsed));
          }
        }}
        onBlur={() => {
          setFocused(false);
          const parsed = allowDecimal ? parseFloat(text) : parseInt(text, 10);
          const clamped = Number.isNaN(parsed) ? min : Math.max(min, parsed);
          setText(String(clamped));
          onValueChange(clamped);
        }}
        className={className}
      />
    );
  }
);

NumberInput.displayName = 'NumberInput';
