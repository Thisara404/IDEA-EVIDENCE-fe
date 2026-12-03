'use client';

import { Check, ChevronDown } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';

export interface PrismSelectOption {
  value: string;
  label: string;
  meta?: string;
  dot?: string;
}

interface PrismSelectProps {
  value: string;
  options: PrismSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  direction?: 'down' | 'up';
  className?: string;
  triggerClassName?: string;
  menuClassName?: string;
  disabled?: boolean;
  ariaLabel?: string;
}

export function PrismSelect({
  value,
  options,
  onChange,
  placeholder = 'Select an option',
  direction = 'down',
  className = '',
  triggerClassName = '',
  menuClassName = '',
  disabled = false,
  ariaLabel,
}: PrismSelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selected = options.find((o) => String(o.value) === String(value));

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const posClass = direction === 'up' ? 'bottom-full mb-1.5' : 'top-full mt-1.5';

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${
          triggerClassName || 'input-field'
        }`}
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          {selected?.dot && (
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: selected.dot }}
            />
          )}
          <span className={selected ? 'truncate text-pri' : 'truncate text-mut'}>
            {selected?.label || placeholder}
          </span>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-mut transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className={`prism-select-menu animate-in absolute left-0 right-0 z-50 max-h-64 min-w-[200px] overflow-y-auto rounded-2xl p-1.5 ${posClass} ${menuClassName}`}
        >
          {options.length === 0 ? (
            <div className="px-3 py-2 text-xs text-mut">No options available</div>
          ) : (
            options.map((opt) => {
              const isSelected = String(opt.value) === String(value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`prism-select-option flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs ${
                    isSelected ? 'is-selected' : ''
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2 truncate">
                    {opt.dot && (
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: opt.dot }}
                      />
                    )}
                    <span className="truncate">{opt.label}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    {opt.meta && (
                      <span className="mono text-[10px] text-mut">
                        {opt.meta}
                      </span>
                    )}
                    {isSelected && (
                      <Check
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: 'var(--brand-soft-fg)' }}
                      />
                    )}
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
