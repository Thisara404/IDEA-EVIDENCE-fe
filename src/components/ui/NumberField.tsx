'use client';

import { Minus, Plus } from 'lucide-react';
import React from 'react';

interface NumberFieldProps {
  value: number | string;
  onChange: (value: string) => void;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}

/** Number input with custom − / + steppers (the browser spinners are hidden globally). */
export function NumberField({
  value,
  onChange,
  min,
  max,
  step = 1,
  placeholder,
  ariaLabel,
  className = '',
}: NumberFieldProps) {
  const current = value === '' || value === null ? NaN : Number(value);

  const clamp = (n: number) => {
    let next = n;
    if (typeof min === 'number') next = Math.max(min, next);
    if (typeof max === 'number') next = Math.min(max, next);
    return next;
  };

  const bump = (dir: 1 | -1) => {
    const base = Number.isFinite(current) ? current : (min ?? 0);
    onChange(String(clamp(base + dir * step)));
  };

  const atMin = typeof min === 'number' && Number.isFinite(current) && current <= min;
  const atMax = typeof max === 'number' && Number.isFinite(current) && current >= max;

  return (
    <div
      className={`input-field flex h-[38px] items-center overflow-hidden rounded-[9px] focus-within:border-[var(--brand-solid)] focus-within:shadow-[0_0_0_3px_var(--brand-soft-bg)] ${className}`}
    >
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={step}
        value={value}
        placeholder={placeholder}
        aria-label={ariaLabel}
        onChange={(e) => onChange(e.target.value)}
        className="tabular-nums h-full min-w-0 flex-1 bg-transparent px-3 text-[14px] text-pri outline-none placeholder:text-[var(--text-muted)]"
      />
      <div className="flex h-full shrink-0 items-center gap-0.5 pr-1">
        <button
          type="button"
          tabIndex={-1}
          aria-label="Decrease"
          disabled={atMin}
          onClick={() => bump(-1)}
          className="flex h-7 w-7 items-center justify-center rounded-md text-mut transition hover:bg-[var(--bg-hover)] hover:text-pri disabled:opacity-35 disabled:hover:bg-transparent"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          tabIndex={-1}
          aria-label="Increase"
          disabled={atMax}
          onClick={() => bump(1)}
          className="flex h-7 w-7 items-center justify-center rounded-md text-mut transition hover:bg-[var(--bg-hover)] hover:text-pri disabled:opacity-35 disabled:hover:bg-transparent"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
