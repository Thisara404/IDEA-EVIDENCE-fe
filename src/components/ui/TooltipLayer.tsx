'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * Replaces the browser's native `title` tooltips with a styled one, app-wide.
 * Any element with a `title` (or `data-tip`) attribute gets the custom tooltip on hover/focus;
 * the title is moved to `data-tip` so the native tooltip never shows, and kept as the
 * accessible name when the element has no visible text.
 */
export function TooltipLayer() {
  const [tip, setTip] = useState<{ text: string; rect: DOMRect } | null>(null);
  const [style, setStyle] = useState<React.CSSProperties>({ visibility: 'hidden' });
  const tipRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let current: HTMLElement | null = null;

    const adopt = (el: HTMLElement): string | null => {
      const title = el.getAttribute('title');
      if (title) {
        el.setAttribute('data-tip', title);
        el.removeAttribute('title');
        if (!el.hasAttribute('aria-label') && !el.textContent?.trim()) {
          el.setAttribute('aria-label', title);
        }
      }
      return el.getAttribute('data-tip');
    };

    const findTarget = (node: EventTarget | null): HTMLElement | null => {
      if (!(node instanceof Element)) return null;
      const el = node.closest<HTMLElement>('[title], [data-tip]');
      if (!el || el.tagName === 'IFRAME' || el.tagName === 'HTML') return null;
      return el;
    };

    const hide = () => {
      if (timer) clearTimeout(timer);
      current = null;
      setTip(null);
    };

    const arm = (el: HTMLElement | null, delay: number) => {
      if (el === current) return;
      if (timer) clearTimeout(timer);
      current = el;
      setTip(null);
      if (!el) return;
      const text = adopt(el);
      if (!text) return;
      timer = setTimeout(() => {
        if (current !== el || !el.isConnected) return;
        setTip({ text, rect: el.getBoundingClientRect() });
      }, delay);
    };

    const onPointerOver = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      arm(findTarget(e.target), 450);
    };
    const onPointerOut = (e: PointerEvent) => {
      if (!e.relatedTarget) hide();
    };
    const onFocusIn = (e: FocusEvent) => {
      const el = findTarget(e.target);
      // Only show on keyboard focus, not on mouse clicks.
      if (el && (e.target as HTMLElement).matches?.(':focus-visible')) arm(el, 250);
    };

    document.addEventListener('pointerover', onPointerOver);
    document.addEventListener('pointerout', onPointerOut);
    document.addEventListener('pointerdown', hide, true);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', hide);
    document.addEventListener('keydown', hide);
    window.addEventListener('scroll', hide, true);
    window.addEventListener('blur', hide);
    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener('pointerover', onPointerOver);
      document.removeEventListener('pointerout', onPointerOut);
      document.removeEventListener('pointerdown', hide, true);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', hide);
      document.removeEventListener('keydown', hide);
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('blur', hide);
    };
  }, []);

  useLayoutEffect(() => {
    if (!tip || !tipRef.current) {
      setStyle({ visibility: 'hidden' });
      return;
    }
    const { width, height } = tipRef.current.getBoundingClientRect();
    const pad = 8;
    const gap = 8;
    let top = tip.rect.top - height - gap;
    if (top < pad) top = tip.rect.bottom + gap;
    let left = tip.rect.left + tip.rect.width / 2 - width / 2;
    left = Math.max(pad, Math.min(left, window.innerWidth - width - pad));
    setStyle({ top, left, visibility: 'visible' });
  }, [tip]);

  if (!tip) return null;
  return (
    <div ref={tipRef} role="tooltip" className="app-tooltip" style={style}>
      {tip.text}
    </div>
  );
}
