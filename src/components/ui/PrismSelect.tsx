'use client';

import { Check, ChevronDown } from 'lucide-react';
import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';

export interface PrismSelectOption {
  value: string;
  label: string;
  /** Short text shown at the right edge of the option (e.g. a score). */
  meta?: string;
  /** One-line explanation shown under the label inside the menu. */
  description?: string;
  /** Colour dot shown before the label (CSS colour or var()). */
  dot?: string;
}

interface PrismSelectProps {
  value: string;
  options: PrismSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  /** Preferred side. The menu flips automatically when there is no room. */
  direction?: 'down' | 'up';
  /**
   * field: full-width form control (default)
   * chip:  compact inline control for toolbars and cards
   */
  variant?: 'field' | 'chip';
  /** Text shown before the value inside the trigger, e.g. "Impact". */
  prefix?: string;
  className?: string;
  triggerClassName?: string;
  menuClassName?: string;
  /** Minimum menu width in px (defaults to the trigger width, at least 180). */
  menuMinWidth?: number;
  disabled?: boolean;
  ariaLabel?: string;
  allowReselect?: boolean;
}

interface MenuPosition {
  top: number;
  left: number;
  minWidth: number;
  maxWidth: number;
  placement: 'down' | 'up';
  maxHeight: number;
}

const MENU_MAX_WIDTH = 440;

const GAP = 6;
const VIEWPORT_PAD = 8;

export function PrismSelect({
  value,
  options,
  onChange,
  placeholder = 'Select an option',
  direction = 'down',
  variant = 'field',
  prefix,
  className = '',
  triggerClassName = '',
  menuClassName = '',
  menuMinWidth = 180,
  disabled = false,
  ariaLabel,
  allowReselect = false,
}: PrismSelectProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [pos, setPos] = useState<MenuPosition | null>(null);
  const [mounted, setMounted] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const typeahead = useRef({ text: '', at: 0 });
  const listId = useId();

  const selectedIndex = options.findIndex(
    (o) => String(o.value) === String(value),
  );
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  useEffect(() => setMounted(true), []);

  const place = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const menuHeight = menuRef.current?.scrollHeight ?? 260;
    const maxWidth = Math.min(
      Math.max(MENU_MAX_WIDTH, rect.width),
      vw - VIEWPORT_PAD * 2,
    );
    const minWidth = Math.min(Math.max(rect.width, menuMinWidth), maxWidth);
    // The menu may grow past the trigger to fit its labels; measure it once rendered.
    const width = Math.min(
      Math.max(menuRef.current?.offsetWidth ?? minWidth, minWidth),
      maxWidth,
    );
    const spaceBelow = vh - rect.bottom - GAP - VIEWPORT_PAD;
    const spaceAbove = rect.top - GAP - VIEWPORT_PAD;
    const wanted = Math.min(menuHeight, 320);

    let placement: 'down' | 'up' = direction;
    if (placement === 'down' && spaceBelow < wanted && spaceAbove > spaceBelow) {
      placement = 'up';
    } else if (
      placement === 'up' &&
      spaceAbove < wanted &&
      spaceBelow > spaceAbove
    ) {
      placement = 'down';
    }

    const maxHeight = Math.max(
      120,
      Math.min(320, placement === 'down' ? spaceBelow : spaceAbove),
    );
    const left = Math.min(
      Math.max(VIEWPORT_PAD, rect.left),
      vw - width - VIEWPORT_PAD,
    );
    const top =
      placement === 'down'
        ? rect.bottom + GAP
        : rect.top - GAP - Math.min(menuHeight, maxHeight);

    setPos({ top, left, minWidth, maxWidth, placement, maxHeight });
  }, [direction, menuMinWidth]);

  // Position before paint, then again once the menu has its real height.
  useLayoutEffect(() => {
    if (!open) return;
    place();
    const raf = requestAnimationFrame(place);
    return () => cancelAnimationFrame(raf);
  }, [open, place, options.length]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onScroll = (e: Event) => {
      if (menuRef.current?.contains(e.target as Node)) return;
      place();
    };

    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open, place]);

  // Keep the highlighted option in view while using the keyboard.
  useEffect(() => {
    if (!open || activeIndex < 0) return;
    const el = menuRef.current?.querySelector<HTMLElement>(
      `[data-index="${activeIndex}"]`,
    );
    el?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex]);

  const openMenu = () => {
    if (disabled) return;
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  };

  const closeMenu = (focusTrigger = false) => {
    setOpen(false);
    if (focusTrigger) triggerRef.current?.focus();
  };

  const choose = (index: number) => {
    const opt = options[index];
    if (!opt) return;
    if (allowReselect || String(opt.value) !== String(value)) onChange(opt.value);
    closeMenu(true);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    const last = options.length - 1;

    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        openMenu();
      }
      return;
    }

    switch (e.key) {
      case 'Escape':
        e.preventDefault();
        e.stopPropagation();
        closeMenu(true);
        return;
      case 'Tab':
        closeMenu();
        return;
      case 'ArrowDown':
        e.preventDefault();
        setActiveIndex((i) => (i >= last ? 0 : i + 1));
        return;
      case 'ArrowUp':
        e.preventDefault();
        setActiveIndex((i) => (i <= 0 ? last : i - 1));
        return;
      case 'Home':
        e.preventDefault();
        setActiveIndex(0);
        return;
      case 'End':
        e.preventDefault();
        setActiveIndex(last);
        return;
      case 'Enter':
      case ' ':
        e.preventDefault();
        choose(activeIndex);
        return;
      default:
        if (e.key.length === 1 && /\S/.test(e.key)) {
          const now = Date.now();
          const t = typeahead.current;
          t.text = now - t.at > 600 ? e.key.toLowerCase() : t.text + e.key.toLowerCase();
          t.at = now;
          const hit = options.findIndex((o) =>
            o.label.toLowerCase().startsWith(t.text),
          );
          if (hit >= 0) setActiveIndex(hit);
        }
    }
  };

  const isChip = variant === 'chip';
  const triggerBase = triggerClassName
    ? triggerClassName
    : isChip
      ? 'select-chip'
      : 'select-field';

  return (
    <div
      className={`relative ${isChip && !className.includes('w-') ? 'inline-flex' : ''} ${className}`}
    >
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={
          open && activeIndex >= 0 ? `${listId}-opt-${activeIndex}` : undefined
        }
        data-open={open ? 'true' : undefined}
        onClick={() => (open ? closeMenu() : openMenu())}
        onKeyDown={onKeyDown}
        className={`group flex w-full items-center justify-between gap-2 transition disabled:cursor-not-allowed disabled:opacity-50 ${triggerBase}`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {prefix && (
            <span className="shrink-0 font-normal text-mut">{prefix}</span>
          )}
          {selected?.dot && (
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: selected.dot }}
            />
          )}
          <span className={`truncate ${selected ? 'text-pri' : 'text-mut'}`}>
            {selected?.label || placeholder}
          </span>
        </span>
        <ChevronDown
          aria-hidden
          className={`h-3.5 w-3.5 shrink-0 text-mut transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open &&
        mounted &&
        createPortal(
          <div
            ref={menuRef}
            id={listId}
            role="listbox"
            aria-label={ariaLabel}
            className={`prism-select-menu select-pop fixed z-[120] overflow-y-auto rounded-xl p-1 ${
              pos?.placement === 'up' ? 'origin-bottom' : 'origin-top'
            } ${menuClassName}`}
            style={{
              top: pos?.top ?? -9999,
              left: pos?.left ?? -9999,
              width: 'max-content',
              minWidth: pos?.minWidth,
              maxWidth: pos?.maxWidth ?? MENU_MAX_WIDTH,
              maxHeight: pos?.maxHeight ?? 320,
              visibility: pos ? 'visible' : 'hidden',
            }}
          >
            {options.length === 0 ? (
              <div className="px-3 py-2 text-[13px] text-mut">
                Nothing to choose yet
              </div>
            ) : (
              options.map((opt, i) => {
                const isSelected = i === selectedIndex;
                const isActive = i === activeIndex;
                return (
                  <div
                    key={opt.value}
                    id={`${listId}-opt-${i}`}
                    data-index={i}
                    role="option"
                    aria-selected={isSelected}
                    onPointerEnter={() => setActiveIndex(i)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => choose(i)}
                    className={`prism-select-option flex cursor-pointer items-start justify-between gap-3 rounded-lg px-2.5 py-2 text-left ${
                      isActive ? 'is-active' : ''
                    } ${isSelected ? 'is-selected' : ''}`}
                  >
                    <span className="flex min-w-0 items-start gap-2.5">
                      {opt.dot && (
                        <span
                          className="mt-[7px] h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: opt.dot }}
                        />
                      )}
                      <span className="min-w-0">
                        <span className="line-clamp-2 block text-[13.5px] leading-5">
                          {opt.label}
                        </span>
                        {opt.description && (
                          <span className="mt-0.5 block text-[12.5px] leading-snug text-mut">
                            {opt.description}
                          </span>
                        )}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5 pt-0.5">
                      {opt.meta && (
                        <span className="tabular-nums text-[12.5px] text-mut">
                          {opt.meta}
                        </span>
                      )}
                      <Check
                        aria-hidden
                        className={`h-4 w-4 ${isSelected ? 'opacity-100' : 'opacity-0'}`}
                        style={{ color: 'var(--brand-solid)' }}
                      />
                    </span>
                  </div>
                );
              })
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}
