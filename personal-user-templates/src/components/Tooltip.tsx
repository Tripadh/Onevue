/**
 * Tooltip — the ported guns.lol treatment.
 *
 * The measured treatment is: `rgba(20,20,20,.39)` background, `blur(10px)`
 * backdrop, 15 px radius, `2px solid rgba(26,26,26,.2)` border,
 * `rgba(0,0,0,.45) 0 20px 45px` shadow, 14.4 px text, a 10 px offset from
 * the trigger, 110 ms delay on pointer devices and 55 ms on touch.
 *
 * The styles live in `src/index.css` under `.ov-tooltip`. This component owns
 * the positioning and the portal mounting.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

const OFFSET = 10;

interface TooltipProps {
  label: string;
  children: ReactNode;
  /** Force the tooltip above or below the trigger. Defaults to auto. */
  placement?: 'top' | 'bottom';
}

export function Tooltip({ label, children, placement }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ left: 0, top: 0 });
  const anchorRef = useRef<HTMLSpanElement>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const delayRef = useRef(110);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    delayRef.current = coarse ? 55 : 110;
  }, []);

  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    },
    [],
  );

  function place() {
    const anchor = anchorRef.current;
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const width = anchor.offsetWidth || 0;

    const preferBelow = placement === 'bottom' || (placement !== 'top' && rect.top < 60);

    let top = preferBelow ? rect.bottom + OFFSET : rect.top - OFFSET;
    // Flip when there is no room above.
    if (!preferBelow && top < 8) top = rect.bottom + OFFSET;

    const centered = rect.left + width / 2;
    const left = Math.max(8, Math.min(centered, window.innerWidth - 8));

    setPosition({ left, top });
  }

  function show() {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      place();
      setOpen(true);
    }, delayRef.current);
  }

  function hide() {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setOpen(false);
  }

  return (
    <>
      <span
        ref={anchorRef}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        style={{ display: 'inline-flex', alignItems: 'center' }}
      >
        {children}
      </span>
      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="ov-tooltip"
            data-open="true"
            role="tooltip"
            style={{
              left: position.left,
              top: position.top,
              transform: 'translate(-50%, -100%)',
            }}
          >
            {label}
          </div>,
          document.body,
        )}
    </>
  );
}
